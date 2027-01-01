import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unwatchFile, watchFile } from "node:fs";
import {
  copyFile,
  mkdir,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { basename, dirname, isAbsolute, join, sep } from "node:path";
import { isDeepStrictEqual, promisify } from "node:util";

const WATCH_INTERVAL_MS = 500;
const NO_TAG_OPTION = /^cp: (unrecognized option|.*cp is built without xattr support)/m;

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
  const before = await findToReplace(path);
  const { target } = before;
  const draft = join(dirname(target), `.${randomUUID()}.tmp`);
  try {
    if (before.file) await copyWithPermissions(target, draft);
    await writeFile(draft, text, { flush: true });
    const now = await findToReplace(path);
    if (!isDeepStrictEqual(now, before)) throw new Error("The file changed while saving");
    await rename(draft, target);
  } catch (error) {
    await rm(draft, { force: true }).catch(() => {});
    throw error;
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

async function findToReplace(path: string) {
  const target = await followLinks(path);
  try {
    const bytes = await readFile(target, { flag: "r+" });
    const { dev, ino, mode, ctimeNs } = await stat(target, { bigint: true });
    return { target, file: { bytes, dev, ino, mode, ctimeNs } };
  } catch (error) {
    if (isMissing(error)) return { target, file: null };
    throw error;
  }
}

// Unlike copyFile, cp also keeps the file's group, access list and tags. On Linux, tags need an
// option that some versions of cp lack.
async function copyWithPermissions(from: string, to: string) {
  const env = { ...process.env, LC_ALL: "C" };
  const copy = (...options: string[]) => promisify(execFile)("cp", [...options, from, to], { env });
  if (process.platform === "win32") await copyFile(from, to);
  else if (process.platform !== "linux") await copy("-p");
  else {
    await copy("-p", "--preserve=xattr").catch((error: unknown) => {
      if (!NO_TAG_OPTION.test(String(error))) throw error;
      return copy("-p");
    });
  }
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function watchFigure(path: string, onChange: () => void): () => void {
  watchFile(path, { interval: WATCH_INTERVAL_MS }, onChange);
  return () => unwatchFile(path, onChange);
}
