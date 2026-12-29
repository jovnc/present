import {
  type Box,
  type Drawn,
  inOrder,
  type Point,
  SLIDE_HEIGHT,
  SLIDE_WIDTH,
} from "@present/figure";

export const GRID = 0.5;

export function boxFrom(one: Point, other: Point): Box {
  return {
    x: (one.x + other.x) / 2,
    y: (one.y + other.y) / 2,
    width: Math.abs(one.x - other.x),
    height: Math.abs(one.y - other.y),
  };
}

export function boxesTouch(one: Box, other: Box): boolean {
  return (
    Math.abs(one.x - other.x) <= (one.width + other.width) / 2 &&
    Math.abs(one.y - other.y) <= (one.height + other.height) / 2
  );
}

export function onSlide({ x, y }: Point): Point {
  return {
    x: Math.min(SLIDE_WIDTH, Math.max(0, x)),
    y: Math.min(SLIDE_HEIGHT, Math.max(0, y)),
  };
}

export function onGrid({ x, y }: Point, grid = GRID): Point {
  return { x: Math.round(x / grid) * grid, y: Math.round(y / grid) * grid };
}

export function seenIn(frame: readonly Drawn[]): Drawn[] {
  return inOrder(frame.filter(({ visible, look }) => visible && look.opacity > 0));
}
