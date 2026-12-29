import { type Figure, type FigureObject, unitsAround } from "@present/figure";

export function unitOf(figure: Figure, object: FigureObject): FigureObject[] {
  return unitsAround(figure, object)[0] ?? [object];
}
