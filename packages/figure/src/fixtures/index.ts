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

export const FIGURES = Object.entries(files);

export const SAMPLE = files["./sample.figure"] ?? "";

export const measure = (text: string, size: number) => text.length * size * 0.5;

export function sidesOf(diff: string): { before: string; after: string } {
  const without = (sign: string) =>
    diff
      .split("\n")
      .slice(1)
      .flatMap((line) => (line.startsWith(sign) ? [] : line.slice(2)))
      .join("\n");
  return { before: without("+"), after: without("-") };
}

export function run(source: string): Figure {
  const result = runFigure(source, measure);
  if (!result.ok) throw new Error(`${result.error.code} in\n${source}`);
  return result.figure;
}

export function refusalOf(source: string): string[] {
  const result = runFigure(source, measure);
  if (result.ok) return ["runs"];
  const { code, from, to } = result.error;
  return [code, source.slice(from, to)];
}
