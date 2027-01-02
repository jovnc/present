import { unwatchFile, watchFile } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import { type SavedImages, writeImages } from "../images/figure-images";

const WATCH_INTERVAL_MS = 500;

export type ReadFigure = { ok: true; text: string } | { ok: false; missing: boolean };

export async function readFigure(path: string): Promise<ReadFigure> {
  try {
    const bytes = await readFile(path);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    return { ok: true, text: text.replaceAll(/\r\n?/g, "\n") };
  } catch (error) {
    return {
      ok: false,
      missing: error instanceof Error && "code" in error && error.code === "ENOENT",
    };
  }
}

export async function writeFigure(path: string, text: string, figure: SavedImages) {
  await mkdir(dirname(path), { recursive: true });
  await writeImages(path, text, figure);
  const before = await readFile(path).catch(() => null);
  try {
    await writeFile(path, text);
  } catch (error) {
    if (before) await writeFile(path, before);
    throw error;
  }
}

export function watchFigure(path: string, onChange: () => void): () => void {
  watchFile(path, { interval: WATCH_INTERVAL_MS }, onChange);
  return () => unwatchFile(path, onChange);
}
