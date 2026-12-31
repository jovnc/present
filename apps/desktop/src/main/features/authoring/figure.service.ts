import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { unwatchFile, watchFile } from "node:fs";
import {
  copyFile,
  mkdir,
  open,
  readFile,
  readlink,
  realpath,
  rename,
  rm,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";

const WATCH_INTERVAL_MS = 500;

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
  const target = await followLinks(path);
  const draft = join(dirname(target), `.${randomUUID()}.tmp`);
  try {
    if (await canReplace(target)) await copyWithPermissions(target, draft);
    await writeFile(draft, text, { flush: true });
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
    const link = await readlink(path).catch(() => null);
    return link === null ? path : followLinks(resolve(await realpath(dirname(path)), link));
  }
}

async function canReplace(path: string): Promise<boolean> {
  try {
    const file = await open(path, "r+");
    await file.close();
    return true;
  } catch (error) {
    if (isMissing(error)) return false;
    throw error;
  }
}

// Unlike copyFile, cp -p also keeps the file's group, access list and Finder tags.
async function copyWithPermissions(from: string, to: string) {
  if (process.platform === "win32") await copyFile(from, to);
  else await promisify(execFile)("cp", ["-p", from, to]);
}

function isMissing(error: unknown): boolean {
  return error instanceof Error && "code" in error && error.code === "ENOENT";
}

export function watchFigure(path: string, onChange: () => void): () => void {
  watchFile(path, { interval: WATCH_INTERVAL_MS }, onChange);
  return () => unwatchFile(path, onChange);
}
