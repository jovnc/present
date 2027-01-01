import { spawn } from "node:child_process";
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
import { isDeepStrictEqual } from "node:util";

const WATCH_INTERVAL_MS = 500;
// On Windows, UV_FS_O_EXLOCK keeps others from opening, moving or deleting the draft until it closes.
const UV_FS_O_EXLOCK = 0x10000000;
// These open a folder without needing permission to list it. Node doesn't name them, and the Linux
// value holds on every processor Electron supports.
const LINUX_O_PATH = 0o10000000;
const MACOS_O_EXEC = 0x40000000;
const FOLDER =
  (process.platform === "linux" ? LINUX_O_PATH : MACOS_O_EXEC) |
  constants.O_DIRECTORY |
  constants.O_NOFOLLOW;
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
  let template: Opened | null = null;
  let staging: Folder | null = null;
  let draft: Opened | null = null;
  try {
    // On macOS a new figure can't take the access its folder passes on once its draft is somewhere
    // private, so an empty file takes it instead.
    if (process.platform === "darwin" && !file) {
      template = await identify(await open(`${name}.access`, "wx+"));
    }
    if (process.platform !== "win32") {
      await mkdir(name, { mode: 0o700 });
      staging = await openFolder(name);
      await checkPrivate(staging.handle);
      await dropInheritedAccess(staging.handle);
      draftPath = join(staging.path, "draft");
    }
    const source = file ?? template?.handle;
    draft = await identify(await open(draftPath, NEW_DRAFT, source ? 0o600 : 0o666));
    if (file && process.platform === "win32") {
      await copyWindowsAccess(target, await identify(file), draftPath);
      if (!(await isAt(draftPath, draft))) throw new Error("The draft changed while saving");
    } else if (source) await copyWithPermissions(source, draft.handle);
    await draft.handle.writeFile(text);
    await draft.handle.sync();
    // FAT drives give a file a new number once it has contents.
    draft = await identify(draft.handle);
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
    if (template) await discard(`${name}.access`, template, unlink);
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
  const parent = process.platform === "win32" ? null : await openFolder(dirname(found));
  const folder = parent?.path ?? dirname(found);
  const target = join(folder, basename(found));
  let file: FileHandle | null = null;
  const close = async () => {
    await Promise.all([file?.close(), parent?.handle.close()]);
  };
  try {
    file = await open(target, constants.O_RDWR | constants.O_NOFOLLOW).catch((error) => {
      if (isMissing(error)) return null;
      throw error;
    });
    const version = {
      found,
      folder: [parent?.dev, parent?.ino],
      file: file && (await versionOf(file)),
    };
    return { folder, target, file, version, close };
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
async function openFolder(path: string): Promise<Folder> {
  const handle = await open(path, FOLDER);
  try {
    const folder = await identify(handle);
    if (process.platform === "linux") return { ...folder, path: `/proc/self/fd/${handle.fd}` };
    const byId = `/.vol/${folder.dev}/${folder.ino}`;
    const found = await lstat(byId).catch(() => null);
    if (!found) return { ...folder, path };
    if (!(await isAt(byId, folder))) throw new Error("The folder changed while saving");
    return { ...folder, path: byId };
  } catch (error) {
    await handle.close();
    throw error;
  }
}

async function checkPrivate(folder: FileHandle) {
  const { uid, mode } = await folder.stat();
  if (uid !== process.geteuid?.() || (mode & 0o077) !== 0) {
    throw new Error("The draft's folder isn't private");
  }
}

// On macOS a folder's access list can let others in whatever its mode says. On Linux the mode wins.
async function dropInheritedAccess(folder: FileHandle) {
  if (process.platform !== "darwin") return;
  await run("/bin/chmod", ["-N", "/dev/fd/3"], folder).catch((error: unknown) => {
    const hasNoLists = String(error).includes("Operation not supported");
    if (!hasNoLists) throw error;
  });
}

// Removes only what this save made, leaving anything that has taken its place. Never throws, so
// that whatever else is open still gets closed.
async function discard(path: string, made: Opened, remove: (path: string) => Promise<void>) {
  const latest = await identify(made.handle).catch(() => made);
  await made.handle.close().catch(() => {});
  if (await isAt(path, latest).catch(() => false)) await remove(path).catch(() => {});
}

type Opened = { handle: FileHandle; dev: bigint; ino: bigint };
type Folder = Opened & { path: string };

async function identify(handle: FileHandle): Promise<Opened> {
  const { dev, ino } = await handle.stat({ bigint: true });
  return { handle, dev, ino };
}

async function isAt(path: string, { dev, ino }: Opened): Promise<boolean> {
  const found = await lstat(path, { bigint: true });
  return found.dev === dev && found.ino === ino;
}

// On macOS, cp leaves out the entries a file inherited from its folder, so this copies the whole
// list. 256 asks for the extended list, and error 2 means the file has none.
const COPY_ACCESS_LIST = `
  ObjC.bindFunction("acl_get_fd_np", ["long", ["int", "int"]]);
  ObjC.bindFunction("acl_set_fd_np", ["int", ["int", "long", "int"]]);
  ObjC.bindFunction("__error", ["int *", []]);
  const list = Number($.acl_get_fd_np(3, 256));
  const isKept = list === 0 ? $.__error()[0] === 2 : $.acl_set_fd_np(4, list, 256) === 0;
  if (!isKept) throw new Error("The figure's access list wasn't copied");
`;

// Node can't copy a file's access list and tags, but cp can. It copies between open files, not
// paths, which another program could point elsewhere meanwhile.
async function copyWithPermissions(from: FileHandle, to: FileHandle) {
  const tagOptions = process.platform === "linux" ? ["--preserve=xattr"] : [];
  await run("cp", ["-p", ...tagOptions, "/dev/fd/3", "/dev/fd/4"], from, to);
  await checkSameOwner(from, to);
  if (process.platform === "darwin") {
    await run("/usr/bin/osascript", ["-l", "JavaScript", "-e", COPY_ACCESS_LIST], from, to);
  }
  await to.truncate();
}

// cp carries on without a word when it isn't allowed to keep the owner or group.
async function checkSameOwner(from: FileHandle, to: FileHandle) {
  const [original, draft] = await Promise.all([from.stat(), to.stat()]);
  if (draft.uid !== original.uid || draft.gid !== original.gid) {
    throw new Error("Saving would change who the file belongs to");
  }
}

// Gives the command each file as /dev/fd/3, /dev/fd/4 and so on.
async function run(command: string, options: string[], ...files: FileHandle[]) {
  const child = spawn(command, options, {
    env: { ...process.env, LC_ALL: "C" },
    stdio: ["ignore", "ignore", "pipe", ...files.map(({ fd }) => fd)],
  });
  let problem = "";
  child.stderr?.on("data", (data) => (problem += data));
  await once(child, "close");
  if (child.exitCode !== 0) throw new Error(problem);
}

// Opening the original without sharing deletion stops it from being moved or replaced, so it stays
// open until we have checked which file it is and closed the input. An access list partly inherited from another folder
// can't be kept as it was, because Windows inherits from the current one instead, so its entries
// become the draft's own.
const COPY_ACCESS = `
  $ErrorActionPreference = 'Stop'
  $original = [IO.FileStream]::new($env:PRESENT_ORIGINAL, 'Open', 'Read', 'ReadWrite')
  function Test-Encrypted($path) {
    [IO.File]::GetAttributes($path).HasFlag([IO.FileAttributes]::Encrypted)
  }
  if ((Test-Encrypted $env:PRESENT_ORIGINAL) -and -not (Test-Encrypted $env:PRESENT_DRAFT)) {
    throw 'Saving would remove the encryption of the file'
  }
  $rules = $original.GetAccessControl().GetSecurityDescriptorSddlForm('Access')
  $access = [Security.AccessControl.FileSecurity]::new()
  $access.SetSecurityDescriptorSddlForm($rules, 'Access')
  [IO.File]::SetAccessControl($env:PRESENT_DRAFT, $access)
  $copied = [IO.File]::GetAccessControl($env:PRESENT_DRAFT, 'Access').GetSecurityDescriptorSddlForm('Access')
  if ($copied.Replace('AI(', '(') -cne $rules.Replace('AI(', '(')) {
    $access.SetAccessRuleProtection($true, $true)
    [IO.File]::SetAccessControl($env:PRESENT_DRAFT, $access)
  }
  [Console]::Out.WriteLine('copied')
  [void][Console]::In.ReadToEnd()
`;

async function copyWindowsAccess(path: string, original: Opened, draft: string) {
  const system = join(process.env.SystemRoot ?? "C:\\Windows", "System32");
  const shell = spawn(
    join(system, "WindowsPowerShell", "v1.0", "powershell.exe"),
    ["-NoProfile", "-NonInteractive", "-Command", COPY_ACCESS],
    {
      env: { ...process.env, PRESENT_ORIGINAL: path, PRESENT_DRAFT: draft },
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 30_000,
      windowsHide: true,
    },
  );
  let problem = "";
  shell.stderr.on("data", (data) => (problem += data));
  shell.stdin.on("error", () => {});
  const closed = once(shell, "close");
  let said = "";
  const answered = new Promise<void>((resolve) => {
    shell.stdout.on("data", (data) => {
      said += data;
      if (said.includes("\n")) resolve();
    });
  });
  await Promise.race([answered, closed]);
  const isSame = await isAt(path, original).catch(() => false);
  // Signal 0 only asks whether it is still running, and so still holds the original.
  const wasWaiting = shell.kill(0);
  shell.stdin.end();
  await closed;
  if (said.trim() !== "copied" || !wasWaiting || shell.exitCode !== 0) {
    throw new Error(`The figure's access list wasn't copied. ${problem}`);
  }
  if (!isSame) throw new Error("The file changed while saving");
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function watchFigure(path: string, onChange: () => void): () => void {
  watchFile(path, { interval: WATCH_INTERVAL_MS }, onChange);
  return () => unwatchFile(path, onChange);
}
