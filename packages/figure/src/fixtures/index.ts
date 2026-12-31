import { type Figure, runFigure } from "../run";

export const measure = (text: string, size: number) => text.length * size * 0.5;

export function run(source: string): Figure {
  const result = runFigure(source, measure);
  if (!result.ok) throw new Error(`${result.error.code} in\n${source}`);
  return result.figure;
}
