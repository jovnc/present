import type { Drawn } from "../../../animation/frame";
import type { Box } from "../../../objects/boxes";
import { type Point, SLIDE_HEIGHT, SLIDE_WIDTH } from "../../../objects/slide";
import { rotationOf, turned } from "../../../objects/turning";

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

export function firstAlong(from: Point, way: Point, drawn: readonly Drawn[]): Drawn | undefined {
  const ahead = drawn.flatMap((each) => {
    const along = (each.own.x - from.x) * way.x + (each.own.y - from.y) * way.y;
    const isInWay = boxesAround(each).every(({ box, rotation }) => {
      const aside = Math.abs((box.x - from.x) * way.y - (box.y - from.y) * way.x);
      const inside = turned(way, { x: 0, y: 0 }, -rotation);
      return aside <= (Math.abs(inside.y) * box.width + Math.abs(inside.x) * box.height) / 2;
    });
    return along > 0 && isInWay ? [{ each, along }] : [];
  });
  return ahead.toSorted((one, other) => one.along - other.along)[0]?.each;
}

export function nearestTo(at: Point, drawn: readonly Drawn[], reach: number): Drawn | undefined {
  const away = drawn.map((each) => {
    const gaps = boxesAround(each).map(({ box, rotation }) => {
      const { x, y } = turned(at, box, -rotation);
      return Math.hypot(
        Math.max(0, Math.abs(box.x - x) - box.width / 2),
        Math.max(0, Math.abs(box.y - y) - box.height / 2),
      );
    });
    return Math.max(...gaps);
  });
  const least = Math.min(...away);
  return least <= reach ? drawn[away.lastIndexOf(least)] : undefined;
}

// A turned thing is inside both of these, and each has empty corners the other leaves out.
function boxesAround({ object, own, box }: Drawn) {
  return [
    { box: own, rotation: rotationOf(object.shape) },
    { box, rotation: 0 },
  ];
}

export function onSlide({ x, y }: Point, spare: Point = { x: 0, y: 0 }): Point {
  return {
    x: Math.max(0, Math.min(SLIDE_WIDTH - spare.x, x)),
    y: Math.max(0, Math.min(SLIDE_HEIGHT - spare.y, y)),
  };
}

export function onGrid({ x, y }: Point, grid = GRID): Point {
  return { x: Math.round(x / grid) * grid, y: Math.round(y / grid) * grid };
}

export function placesByDistance(): Point[] {
  const across = Array.from({ length: 21 }, (_, index) => (10 - index) * 5);
  const down = Array.from({ length: 27 }, (_, index) => (13 - index) * 2);
  return across
    .flatMap((x) => down.map((y) => ({ x, y })))
    .toSorted((one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y));
}
