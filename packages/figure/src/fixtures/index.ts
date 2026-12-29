import { type Figure, runFigure } from "../run";

declare global {
  interface ImportMeta {
    glob: (
      files: string,
      options: { query: "?raw"; import: "default"; eager: true },
    ) => Record<string, string>;
  }
}

const files = import.meta.glob("./*.figure", { query: "?raw", import: "default", eager: true });

export const SAMPLE = files["./sample.figure"] ?? "";

export const measure = (text: string, size: number) => text.length * size * 0.5;

export function run(source: string): Figure {
  const result = runFigure(source, measure);
  if (!result.ok) throw new Error(`${result.error.code} in\n${source}`);
  return result.figure;
}
