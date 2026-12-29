import { readFile } from "node:fs/promises";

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
