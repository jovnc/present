import { type Box, type FigureObject, valuesOf } from "@present/figure";

export const THIN = 0.12;
export const MARGIN = 0.5;
export const DOT = 0.55;
const CHART_MARGIN = 2;

export function marginOf(object: FigureObject): number {
  return valuesOf(object) ? CHART_MARGIN : MARGIN;
}

export function grown(box: Box, by: number): Box {
  return { ...box, width: box.width + by * 2, height: box.height + by * 2 };
}

export function edges(box: Box, margin = 0) {
  const { x, y, width, height } = grown(box, margin);
  return { x: x - width / 2, y: y - height / 2, width, height };
}
