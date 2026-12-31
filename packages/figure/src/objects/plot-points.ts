import type { Box } from "./boxes";
import type { ObjectKind, Shape } from "./shape";
import type { Point } from "./slide";

export type PlotShape = Extract<Shape, { kind: ObjectKind.Plot }>;

export function plotScale({ values }: PlotShape): { lowest: number; range: number } {
  const lowest = Math.min(0, ...values);
  return { lowest, range: Math.max(...values) - lowest || 1 };
}

export function plotPoints(shape: PlotShape, { x, y, width, height }: Box): Point[] {
  const { lowest, range } = plotScale(shape);
  const [left, foot] = [x - width / 2, y - height / 2 + shape.height];
  return shape.values.map((value, index) => ({
    x: left + (index / (shape.values.length - 1)) * width,
    y: foot - ((value - lowest) / range) * shape.height,
  }));
}
