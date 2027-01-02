import { type Figure, runFigure } from "@present/figure";

export function run(source: string): Figure {
  const result = runFigure(source, (text, size) => text.length * size * 0.5);
  if (!result.ok) throw new Error(`${result.error.code} in\n${source}`);
  return result.figure;
}
