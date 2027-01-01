import { execFile, spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { once } from "node:events";
import { constants, unwatchFile, watchFile } from "node:fs";
import {
  type FileHandle,
  lstat,
  mkdir,
  open,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
} from "node:fs/promises";
import { basename, dirname, isAbsolute, join, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { isDeepStrictEqual, promisify } from "node:util";

const WATCH_INTERVAL_MS = 500;
// On Windows, UV_FS_O_EXLOCK keeps others from opening, moving or deleting the draft until it closes.
const UV_FS_O_EXLOCK = 0x10000000;
const NEW_DRAFT =
  constants.O_WRONLY |
  constants.O_CREAT |
  constants.O_EXCL |
  (process.platform === "win32" ? UV_FS_O_EXLOCK : constants.O_APPEND);
const NO_TAG_OPTION = /cp: (unrecognized option|.*built without xattr support)/;

export type ReadFigure = { ok: true; text: string } | { ok: false; missing: boolean };

export async function readFigure(path: string): Promise<ReadFigure> {
  try {
    const bytes = await readFile(path);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { ok: true, text: text.replaceAll(/\r\n?/g, "\n") };
  } catch (error) {
    return { ok: false, missing: isMissing(error) };
  }
}

export async function writeFigure(path: string, text: string) {
  await mkdir(dirname(path), { recursive: true });
  const { target, file, version } = await openToReplace(path);
  const draftPath = join(dirname(target), `.${randomUUID()}.tmp`);
  let draft: FileHandle | null = null;
  try {
    draft = await open(draftPath, NEW_DRAFT, file ? 0o600 : 0o666);
    if (file && process.platform === "win32") {
      await copyWindowsAccess(target, draftPath);
      if (!(await isAt(target, file))) throw new Error("The file changed while saving");
      if (!(await isAt(draftPath, draft))) throw new Error("The draft changed while saving");
    } else if (file) await copyWithPermissions(file, draft);
    await draft.writeFile(text);
    await draft.sync();
    const now = await openToReplace(path);
    await now.file?.close();
    await file?.close();
    if (now.target !== target || !isDeepStrictEqual(now.version, version)) {
      throw new Error("The file changed while saving");
    }
    if (!(await isAt(draftPath, draft))) throw new Error("The draft changed while saving");
    await draft.close();
    await rename(draftPath, target);
  } catch (error) {
    await draft?.close();
    await rm(draftPath, { force: true }).catch(() => {});
    throw error;
  } finally {
    await file?.close();
  }
}

async function followLinks(path: string): Promise<string> {
  try {
    return await realpath(path);
  } catch (error) {
    if (!isMissing(error)) throw error;
    const folder = await realpath(dirname(path));
    const link = await readlink(path).catch(() => null);
    if (link === null) return join(folder, basename(path));
    // Not join: it would drop the missing folder from "missing/../other.figure".
    return followLinks(isAbsolute(link) ? link : `${folder}${sep}${link}`);
  }
}

async function openToReplace(path: string) {
  const target = await followLinks(path);
  const file = await open(target, constants.O_RDWR | constants.O_NOFOLLOW).catch((error) => {
    if (isMissing(error)) return null;
    throw error;
  });
  if (!file) return { target, file, version: null };
  try {
    const hash = createHash("sha256");
    // Reading from a position leaves the file at its start, where cp needs it.
    await pipeline(file.createReadStream({ start: 0, autoClose: false }), hash);
    const { dev, ino, mode, ctimeNs } = await file.stat({ bigint: true });
    return { target, file, version: { contents: hash.digest("hex"), dev, ino, mode, ctimeNs } };
  } catch (error) {
    await file.close();
    throw error;
  }
}

async function isAt(path: string, file: FileHandle): Promise<boolean> {
  const [found, opened] = await Promise.all([
    lstat(path, { bigint: true }),
    file.stat({ bigint: true }),
  ]);
  return found.dev === opened.dev && found.ino === opened.ino;
}

// Node can't copy a file's access list and tags, but cp can. On Linux, tags need an option that
// some versions of cp lack.
async function copyWithPermissions(from: FileHandle, to: FileHandle) {
  const tagOptions = process.platform === "linux" ? ["--preserve=xattr"] : [];
  try {
    await runCopy(from, to, "-p", ...tagOptions);
  } catch (error) {
    if (!NO_TAG_OPTION.test(String(error))) throw error;
    const { gid, mode } = await from.stat();
    await to.chown(-1, gid).catch(() => {});
    await to.chmod(mode);
  }
  await to.truncate();
}

// Copies between open files, not paths, which another program could point elsewhere meanwhile.
async function runCopy(from: FileHandle, to: FileHandle, ...options: string[]) {
  const cp = spawn("cp", [...options, "/dev/fd/3", "/dev/fd/4"], {
    env: { ...process.env, LC_ALL: "C" },
    stdio: ["ignore", "ignore", "pipe", from.fd, to.fd],
  });
  let problem = "";
  cp.stderr?.on("data", (data) => (problem += data));
  await once(cp, "close");
  if (cp.exitCode !== 0) throw new Error(problem);
}

// An access list partly inherited from another folder can't be kept as it was, because Windows
// inherits from the current one instead, so its entries become the draft's own.
const COPY_ACCESS = `
  $ErrorActionPreference = 'Stop'
  function Get-Rules($path) {
    [IO.File]::GetAccessControl($path, 'Access').GetSecurityDescriptorSddlForm('Access')
  }
  $rules = Get-Rules $env:PRESENT_ORIGINAL
  $access = [Security.AccessControl.FileSecurity]::new()
  $access.SetSecurityDescriptorSddlForm($rules, 'Access')
  [IO.File]::SetAccessControl($env:PRESENT_DRAFT, $access)
  if ((Get-Rules $env:PRESENT_DRAFT).Replace('AI(', '(') -cne $rules.Replace('AI(', '(')) {
    $access.SetAccessRuleProtection($true, $true)
    [IO.File]::SetAccessControl($env:PRESENT_DRAFT, $access)
  }
`;

async function copyWindowsAccess(original: string, draft: string) {
  const system = join(process.env.SystemRoot ?? "C:\\Windows", "System32");
  await promisify(execFile)(
    join(system, "WindowsPowerShell", "v1.0", "powershell.exe"),
    ["-NoProfile", "-NonInteractive", "-Command", COPY_ACCESS],
    {
      env: { ...process.env, PRESENT_ORIGINAL: original, PRESENT_DRAFT: draft },
      timeout: 30_000,
      windowsHide: true,
    },
  );
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function watchFigure(path: string, onChange: () => void): () => void {
  watchFile(path, { interval: WATCH_INTERVAL_MS }, onChange);
  return () => unwatchFile(path, onChange);
}
