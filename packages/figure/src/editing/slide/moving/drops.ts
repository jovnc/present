import { hasReached } from "../../../animation/progress";
import { canMove } from "../../../language/moving";
import { Adjust, type FigureObject, type Moment, type Placement } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import type { NumberLiteral } from "../../../syntax/tree";
import { withArgument } from "../../program/calls";
import { type Edit, edited, insertAt, writeNumber, writePoint } from "../../program/edits";
import { besidesPlace, isNear, type Positions, positionsAt, shiftsBetween } from "./positions";

export type Axis = keyof Point;

export type Dial = { number: NumberLiteral; rate: number };

export type NewLine = (call: string) => Edit[];

export type Dragged = {
  figure: Figure;
  moment: Moment;
  object: FigureObject;
  placement: Placement;
};

export type Draft = Dragged & {
  axes: readonly Axis[];
  dials: Record<Axis, Dial[]>;
  newLine: NewLine | null;
};

export type Move = Draft & {
  moves: ReadonlySet<number>;
  carries: Record<Axis, ReadonlySet<number>>;
};

export type Drop = { figure: Figure; shifts: Positions };

export const AXES = ["x", "y"] as const;
const GRID = 0.5;
const ROUNDING = 1e-3;

export function snapBy(draft: Draft, by: Point): Point {
  return landingOn(draft, by, (place) => Math.round(place / GRID) * GRID);
}

export function tidyBy(draft: Draft, by: Point): Point {
  return landingOn(draft, by, tidy);
}

export function tidy(place: number): number {
  const exact = Number(place.toFixed(2));
  return isNear(place, exact) ? exact : Number(place.toFixed(1));
}

function landingOn({ placement }: Draft, by: Point, round: (place: number) => number): Point {
  const land = (axis: Axis) => {
    const start = placement.adjust === Adjust.At ? placement[axis] : 0;
    return round(start + by[axis]) - start;
  };
  return { x: land("x"), y: land("y") };
}

export function dropAt(drafts: readonly Draft[], by: Point): Drop | null {
  return dropEach(drafts, () => by);
}

export function dropEach(
  drafts: readonly Draft[],
  byOf: (object: FigureObject) => Point,
): Drop | null {
  const [first] = drafts;
  if (!first) return null;
  const { figure, moment } = first;
  const edits = drafts.flatMap((draft) => editsFor(draft, byOf(draft.object)));
  const moved = edited(figure, once(edits));
  if (!moved || besidesPlace(moved) !== besidesPlace(figure)) return null;
  const shifts = shiftsBetween(positionsAt(figure, moment), positionsAt(moved, moment));
  const leading = drafts.map(({ object }) => byOf(object));
  const isEven =
    drafts.every(({ object }) => landsEvenly(shifts[object.id], byOf(object))) &&
    othersFollow(first, leading, shifts);
  return isEven ? { figure: moved, shifts } : null;
}

function once(edits: Edit[]): Edit[] {
  const written = new Set<number>();
  return edits.filter(({ from, to }) => {
    if (from === to) return true;
    const isNew = !written.has(from);
    written.add(from);
    return isNew;
  });
}

function editsFor({ figure, axes, dials, placement, newLine }: Draft, by: Point): Edit[] {
  const edits = new Map<number, Edit>();
  const rest = { x: 0, y: 0 };
  for (const axis of axes) {
    if (dials[axis].length === 0) rest[axis] = by[axis];
    if (by[axis] === 0) continue;
    for (const { number, rate } of dials[axis]) {
      const insert = writeNumber(Number(number.value) + by[axis] / rate);
      edits.set(number.from, { from: number.from, to: number.to, insert });
    }
  }
  if (rest.x === 0 && rest.y === 0) return [...edits.values()];
  const added = newLine?.(`.shift${writePoint(rest)}`) ?? [addition(figure, placement, rest)];
  return [...edits.values(), ...added];
}

function addition({ program }: Figure, { call, adjust, x, y }: Placement, by: Point): Edit {
  switch (adjust) {
    case Adjust.At:
      return withArgument(program, call, "at", writePoint({ x: x + by.x, y: y + by.y }));
    case Adjust.Glide:
      return withArgument(program, call, "shift", writePoint(by));
    case Adjust.Shift:
      break;
  }
  return insertAt(call.to, `.shift${writePoint(by)}`);
}

function landsEvenly(points: readonly Point[] = [], by: Point): boolean {
  const isThere = (point: Point) => AXES.every((axis) => isNear(point[axis], by[axis], ROUNDING));
  return points.length > 0 && points.every(isThere);
}

function othersFollow(
  { figure, moment }: Draft,
  leading: readonly Point[],
  shifts: Positions,
): boolean {
  const followsOrStays = (point: Point) =>
    AXES.every(
      (axis) =>
        isNear(point[axis], 0) || leading.some((by) => isNear(point[axis], by[axis], ROUNDING)),
    );
  return figure.objects.every(
    (each) => (shifts[each.id] ?? []).every(followsOrStays) || hangsOnLine(each, moment),
  );
}

function hangsOnLine(object: FigureObject, moment: Moment, seen = new Set([object])): boolean {
  const against = object.placements.findLast((each) => hasReached(each, moment))?.against;
  if (!against || seen.has(against)) return false;
  return !canMove(against) || hangsOnLine(against, moment, seen.add(against));
}
