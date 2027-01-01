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
  rmdir,
  unlink,
} from "node:fs/promises";
import { basename, dirname, isAbsolute, join, sep } from "node:path";
import { pipeline } from "node:stream/promises";
import { isDeepStrictEqual, promisify } from "node:util";

const WATCH_INTERVAL_MS = 500;
// On Windows, UV_FS_O_EXLOCK keeps others from opening, moving or deleting the draft until it closes.
const UV_FS_O_EXLOCK = 0x10000000;
const FOLDER = constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW;
const NEW_DRAFT =
  constants.O_WRONLY |
  constants.O_CREAT |
  constants.O_EXCL |
  (process.platform === "win32" ? UV_FS_O_EXLOCK : constants.O_APPEND);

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
  const original = await openToReplace(path);
  const { file, target } = original;
  const name = join(original.folder, `.${randomUUID()}.tmp`);
  let draftPath = name;
  let staging: Opened | null = null;
  let draft: Opened | null = null;
  try {
    if (process.platform === "linux") {
      await mkdir(name, { mode: 0o700 });
      staging = await identify(await open(name, FOLDER));
      const { uid, mode } = await staging.handle.stat();
      if (uid !== process.geteuid?.() || (mode & 0o077) !== 0) {
        throw new Error("The draft's folder isn't private");
      }
      draftPath = `/proc/self/fd/${staging.handle.fd}/draft`;
    }
    draft = await identify(await open(draftPath, NEW_DRAFT, file ? 0o600 : 0o666));
    if (file && process.platform === "win32") {
      await copyWindowsAccess(target, draftPath);
      if (!(await isAt(target, await identify(file))))
        throw new Error("The file changed while saving");
      if (!(await isAt(draftPath, draft))) throw new Error("The draft changed while saving");
    } else if (file) await copyWithPermissions(file, draft.handle);
    await draft.handle.writeFile(text);
    await draft.handle.sync();
    const now = await openToReplace(path);
    await now.close();
    await file?.close();
    if (!isDeepStrictEqual(now.version, original.version)) {
      throw new Error("The file changed while saving");
    }
    if (!(await isAt(draftPath, draft))) throw new Error("The draft changed while saving");
    await draft.handle.close();
    await rename(draftPath, target);
  } finally {
    if (draft) await discard(draftPath, draft, unlink);
    if (staging) await discard(name, staging, rmdir);
    await original.close();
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
  const found = await followLinks(path);
  const folder = await openFolder(dirname(found));
  const target = join(folder.path, basename(found));
  let file: FileHandle | null = null;
  const close = async () => {
    await Promise.all([file?.close(), folder.close()]);
  };
  try {
    file = await open(target, constants.O_RDWR | constants.O_NOFOLLOW).catch((error) => {
      if (isMissing(error)) return null;
      throw error;
    });
    const version = { found, folder: folder.id, file: file && (await versionOf(file)) };
    return { folder: folder.path, target, file, version, close };
  } catch (error) {
    await close();
    throw error;
  }
}

async function versionOf(file: FileHandle) {
  const hash = createHash("sha256");
  // Reading from a position leaves the file at its start, where cp needs it.
  await pipeline(file.createReadStream({ start: 0, autoClose: false }), hash);
  const { dev, ino, mode, ctimeNs } = await file.stat({ bigint: true });
  return { contents: hash.digest("hex"), dev, ino, mode, ctimeNs };
}

// Finds a path that keeps leading to the same folder even if it is moved. Some macOS volumes have
// none. Windows doesn't need one: it won't move a folder while the draft inside is open.
async function openFolder(path: string) {
  if (process.platform === "win32") return { path, id: null, close: async () => {} };
  const folder = await open(path, FOLDER);
  const close = () => folder.close();
  try {
    const opened = await identify(folder);
    const { dev, ino } = opened;
    const id = { dev, ino };
    if (process.platform === "linux") return { path: `/proc/self/fd/${folder.fd}`, id, close };
    const byId = `/.vol/${dev}/${ino}`;
    const found = await lstat(byId).catch(() => null);
    if (!found) return { path, id, close };
    if (!(await isAt(byId, opened))) throw new Error("The folder changed while saving");
    return { path: byId, id, close };
  } catch (error) {
    await close();
    throw error;
  }
}

// Removes only what this save made, leaving anything that has taken its place. Never throws, so
// that whatever else is open still gets closed.
async function discard(path: string, made: Opened, remove: (path: string) => Promise<void>) {
  await made.handle.close().catch(() => {});
  if (await isAt(path, made).catch(() => false)) await remove(path).catch(() => {});
}

type Opened = { handle: FileHandle; dev: bigint; ino: bigint };

async function identify(handle: FileHandle): Promise<Opened> {
  const { dev, ino } = await handle.stat({ bigint: true });
  return { handle, dev, ino };
}

async function isAt(path: string, { dev, ino }: Opened): Promise<boolean> {
  const found = await lstat(path, { bigint: true });
  return found.dev === dev && found.ino === ino;
}

// Node can't copy a file's access list and tags, but cp can. It copies between open files, not
// paths, which another program could point elsewhere meanwhile.
async function copyWithPermissions(from: FileHandle, to: FileHandle) {
  const tagOptions = process.platform === "linux" ? ["--preserve=xattr"] : [];
  const cp = spawn("cp", ["-p", ...tagOptions, "/dev/fd/3", "/dev/fd/4"], {
    stdio: ["ignore", "ignore", "pipe", from.fd, to.fd],
  });
  let problem = "";
  cp.stderr?.on("data", (data) => (problem += data));
  await once(cp, "close");
  if (cp.exitCode !== 0) throw new Error(problem);
  await to.truncate();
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
