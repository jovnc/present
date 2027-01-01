import type { Drawn } from "../../../animation/frame";
import type { Box } from "../../../objects/boxes";
import { type Point, SLIDE_HEIGHT, SLIDE_WIDTH } from "../../../objects/slide";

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

export function firstAlong<Each extends { box: Box }>(
  from: Point,
  way: Point,
  drawn: readonly Each[],
): Each | undefined {
  const ahead = drawn.flatMap((each) => {
    const { x, y, width, height } = each.box;
    const along = (x - from.x) * way.x + (y - from.y) * way.y;
    const aside = Math.abs((x - from.x) * way.y) + Math.abs((y - from.y) * way.x);
    const half = (Math.abs(way.y) * width + Math.abs(way.x) * height) / 2;
    return along > 0 && aside <= half ? [{ each, along }] : [];
  });
  return ahead.toSorted((one, other) => one.along - other.along)[0]?.each;
}

export function nearestTo(
  { x, y }: Point,
  drawn: readonly Drawn[],
  reach: number,
): Drawn | undefined {
  const away = drawn.map(({ box }) =>
    Math.hypot(
      Math.max(0, Math.abs(box.x - x) - box.width / 2),
      Math.max(0, Math.abs(box.y - y) - box.height / 2),
    ),
  );
  const least = Math.min(...away);
  return least <= reach ? drawn[away.lastIndexOf(least)] : undefined;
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
