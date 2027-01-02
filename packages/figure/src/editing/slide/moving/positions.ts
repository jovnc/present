import { frameAt } from "../../../animation/frame";
import { isJoined } from "../../../objects/lines";
import { type Clip, FigureObject, type Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";

export type Positions = readonly (readonly Point[])[];

const NEAR = 1e-6;
export const PLACES = 6;

export function isNear(one: number, other: number, tolerance = NEAR): boolean {
  return Math.abs(one - other) <= tolerance;
}

export function positionsAt(figure: Figure, moment: Moment): Positions {
  return frameAt(figure, moment).map(({ object: { shape }, box, line }) => {
    if (!line) return [box];
    return "start" in shape && isJoined(shape) ? [] : line.ends;
  });
}

export function shiftsBetween(before: Positions, after: Positions): Positions {
  return before.map((points, id) =>
    points.map(({ x, y }, index) => {
      const point = after[id]?.[index];
      return point ? { x: point.x - x, y: point.y - y } : { x: Number.NaN, y: Number.NaN };
    }),
  );
}

export function besidesPlace({ stepLengths, objects }: Figure): string {
  return [JSON.stringify(stepLengths), ...objects.map(describe)].join();
}

export function describe({ shape, initial, clips }: FigureObject): string {
  const kept = clips
    .filter((clip, index) => !isPlacedAgain(clip, clips[index + 2]))
    .map(({ step, seconds, duration, change }) => [
      step,
      seconds,
      duration,
      isMove(change) ? change.property : change,
    ]);
  return serialize([shape, initial, kept]);
}

export function serialize(settings: unknown, without = ["x", "y"]): string {
  return JSON.stringify(settings, (key, value: unknown) => {
    if (without.includes(key)) return undefined;
    if (value instanceof FigureObject) return value.id;
    if (typeof value === "number") return value.toFixed(PLACES);
    return typeof value === "bigint" ? String(value) : value;
  });
}

function isMove({ property }: Clip["change"]): boolean {
  return property === "x" || property === "y";
}

function isPlacedAgain({ step, seconds, duration, change }: Clip, next: Clip | undefined): boolean {
  return (
    isMove(change) &&
    next?.change.property === change.property &&
    next.step === step &&
    next.seconds === seconds &&
    duration + next.duration === 0
  );
}
