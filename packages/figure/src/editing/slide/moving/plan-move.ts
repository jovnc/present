import { hasReached } from "../../../animation/progress";
import { Failure } from "../../../errors";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import { canMove, joinedBy, wholeOf } from "../../../language/moving";
import type { FigureObject, Moment, Placement } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import { type Figure, runProgram } from "../../../run";
import { itemsOf } from "../../../syntax/nodes";
import type { NumberLiteral, Span } from "../../../syntax/tree";
import { isSpan, isWithin } from "../../program/blocks";
import { argumentOf, LINE_ENDS, numbersToChange } from "../../program/calls";
import { endOfLine, insertAt } from "../../program/edits";
import { pathAfter } from "../../program/names";
import { whereMade } from "../../program/repeats";
import {
  AXES,
  type Axis,
  type Dial,
  type Draft,
  type Dragged,
  dropAt,
  type Move,
  type NewLine,
} from "./drops";
import { besidesPlace, isNear, positionsAt, shiftsBetween } from "./positions";
import { idsOf } from "./units";

export enum MoveRefusal {
  FollowsOthers = "followsOthers",
  ChangesMore = "changesMore",
  NotAlone = "notAlone",
}

export type MovePlan =
  | { ok: true; moves: Move[]; others: number }
  | { ok: false; reason: MoveRefusal };

type Picking = { figure: Figure; moment: Moment; own: ReadonlySet<number>; alone: boolean };

const OTHER = { x: "y", y: "x" } as const;
const TRIAL = 4;
const NUDGES = [1, 0.01];
const EXTRA_WORK = 2000;
const SEARCH_WORK = 100_000;

export function planMoves(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  alone = false,
): MovePlan {
  const atOnce = planAtOnce(figure, picked, moment, alone);
  if (atOnce) return { ok: true, moves: atOnce, others: 0 };
  const objects = movableIn(picked);
  const picking = { figure, moment, own: idsOf(objects), alone };

  let moves: Move[] = [];
  for (const object of objects) {
    const axes = axesLeft(object, moves);
    if (axes.length === 0) continue;
    const plan = planMove(picking, object);
    if ("reason" in plan) return { ok: false, ...plan };
    const next = { ...plan, axes };
    const earlier = moves.map((move) => ({
      ...move,
      axes: axesLeft(move.object, [next], move.axes),
    }));
    moves = [...earlier.filter((move) => move.axes.length > 0), next];
  }
  if (moves.length === 0) return { ok: false, reason: MoveRefusal.FollowsOthers };
  const isTogether = moves.length === 1 || dropAt(moves, { x: TRIAL, y: TRIAL });
  return isTogether
    ? { ok: true, moves, others: othersIn(picking, moves) }
    : { ok: false, reason: MoveRefusal.ChangesMore };
}

function othersIn({ figure, own, alone }: Picking, plans: readonly Move[]): number {
  const moves = new Set(plans.flatMap((plan) => [...plan.moves]));
  const others = figure.objects.filter(({ id }) => moves.has(id) && !own.has(id));
  return alone ? others.length : others.filter((other) => !isFollowing(other, moves)).length;
}

function isFollowing({ placements }: FigureObject, moves: ReadonlySet<number>): boolean {
  return placements.some(
    ({ against }) => against && [against, ...joinedBy(against)].some(({ id }) => moves.has(id)),
  );
}

export function planAtOnce(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  alone = false,
): Move[] | null {
  const objects = movableIn(picked);
  const drafts: Draft[] = [];
  for (const object of objects) {
    const placement = placementOf(object, moment);
    const dials = placement && ownDials(figure, object, placement);
    if (!dials) return null;
    drafts.push({ figure, moment, object, placement, axes: AXES, dials, newLine: null });
  }
  const drop = dropAt(drafts, { x: TRIAL, y: TRIAL });
  if (!drop) return null;
  const moved = figure.objects.filter(({ id }) => isMoved(drop.shifts[id])).map(({ id }) => id);
  const elsewhere = movedInOtherSteps(figure, drop.figure, new Set(moved));
  const moves = new Set([...moved, ...elsewhere]);
  if (!drafts.every(({ object }) => staysSteady(figure, drop.figure, object, moment))) return null;
  const plans = drafts.map((draft) => ({ ...draft, moves, carries: { x: moves, y: moves } }));
  return othersIn({ figure, moment, own: idsOf(objects), alone }, plans) === 0 ? plans : null;
}

function movableIn(picked: readonly FigureObject[]): FigureObject[] {
  return [...new Set(picked.map(wholeOf))].filter(canMove);
}

function ownDials(
  { program }: Figure,
  { shape, made }: FigureObject,
  { call }: Placement,
): Draft["dials"] | null {
  if (!isSpan(call, made.call) || !isMakeable(shape.kind)) return null;
  const order = Object.keys(OBJECTS[shape.kind]);
  const dials: Draft["dials"] = { x: [], y: [] };
  for (const name of "start" in shape ? LINE_ENDS : ["at"]) {
    const place = argumentOf(program, call, name, order)?.value;
    const items = place ? itemsOf(place) : [];
    for (const [index, axis] of AXES.entries()) {
      const number = program.numbers.find((each) => isSpan(each, items[index]));
      if (!number) return null;
      dials[axis].push({ number, rate: 1 });
    }
  }
  return dials;
}

function placementOf({ placements }: FigureObject, moment: Moment): Placement | undefined {
  return placements.findLast((each) => hasReached(each, moment)) ?? placements[0];
}

function isMoved(shifts: readonly Point[] = []): boolean {
  return shifts.some(({ x, y }) => !isNear(x, 0) || !isNear(y, 0));
}

function staysSteady(
  before: Figure,
  after: Figure,
  { id, placements }: FigureObject,
  moment: Moment,
): boolean {
  const later = new Set(placements.map(({ step }) => step).filter((step) => step > moment.step));
  return [...later].every((step) => {
    const then = { step, seconds: Infinity };
    const [shift] = shiftsBetween(positionsAt(before, then), positionsAt(after, then))[id] ?? [];
    return shift && AXES.every((axis) => [0, TRIAL].some((by) => isNear(shift[axis], by)));
  });
}

function axesLeft(
  { id }: FigureObject,
  moves: readonly Move[],
  among: readonly Axis[] = AXES,
): readonly Axis[] {
  return among.filter(
    (axis) => !moves.some(({ axes, carries }) => axes.includes(axis) && carries[axis].has(id)),
  );
}

function planMove(picking: Picking, object: FigureObject): Move | { reason: MoveRefusal } {
  const { figure, moment, own, alone } = picking;
  const placement = placementOf(object, moment);
  if (!placement) return { reason: MoveRefusal.FollowsOthers };

  const dragged = { figure, moment, object, placement };
  const together = tryMove(dragged, dialSets(dragged), null);
  if (together && othersIn(picking, [together]) === 0) return together;
  const movesBy = (newLine: NewLine) => tryMove(dragged, { x: [[]], y: [[]] }, newLine) ?? [];
  const newLines = newLinesFor(dragged);
  const named = newLines.flatMap(movesBy);
  const apart =
    named.length > 0 ? named : [whereMade(figure, object, own) ?? []].flat().flatMap(movesBy);
  const [fewest] = [...apart, ...(together ? [together] : [])].toSorted(
    (one, other) => othersIn(picking, [one]) - othersIn(picking, [other]),
  );
  if (fewest && !(alone && othersIn(picking, [fewest]) > 0)) return fewest;
  return { reason: newLines.length > 0 ? MoveRefusal.ChangesMore : MoveRefusal.NotAlone };
}

function tryMove(
  dragged: Dragged,
  sets: Record<Axis, Dial[][]>,
  newLine: NewLine | null,
): Move | null {
  const { figure, moment, object, placement } = dragged;
  const anchor = figure.objects.filter((each) => wholeOf(each) === placement.against);
  const dials: Draft["dials"] = { x: [], y: [] };
  const moves = new Set<number>();
  const carries: Move["carries"] = { x: new Set(), y: new Set() };
  for (const axis of AXES) {
    const found = sets[axis].find((set) => {
      const draft = { ...dragged, axes: AXES, dials: { ...dials, [axis]: set }, newLine };
      const drop = dropAt([draft], { x: 0, y: 0, [axis]: TRIAL });
      if (!drop || !staysSteady(figure, drop.figure, object, moment)) return false;
      const isCarried = ({ id }: FigureObject) => isMoved(drop.shifts[id]);
      if (set.length > 0 && anchor.some(isCarried)) return false;
      const moved = figure.objects.filter(isCarried);
      const elsewhere = movedInOtherSteps(
        figure,
        drop.figure,
        new Set([...moves, ...moved.map(({ id }) => id)]),
      );
      for (const { id } of moved) moves.add(id);
      if (newLine && elsewhere.some((id) => !moves.has(id))) return false;
      for (const id of elsewhere) moves.add(id);
      const evenly = moved.filter(({ id }) =>
        drop.shifts[id]?.every((shift) => isNear(shift[axis], TRIAL)),
      );
      carries[axis] = new Set(evenly.map(({ id }) => id));
      return true;
    });
    if (!found) return null;
    dials[axis] = found;
  }
  return { ...dragged, axes: AXES, dials, newLine, moves, carries };
}

function movedInOtherSteps(
  { objects }: Figure,
  after: Figure,
  moves: ReadonlySet<number>,
): number[] {
  const carried = new Set(moves);
  return objects.flatMap((object) => {
    const { id, placements } = object;
    if (joinedBy(object).some((end) => carried.has(end.id))) carried.add(id);
    const elsewhere = placements.filter(({ x, y }, index) => {
      const same = after.objects[id]?.placements[index];
      return !same || !isNear(x, same.x) || !isNear(y, same.y);
    });
    if (elsewhere.length === 0) return [];
    const follows = elsewhere.every(({ against }) => against && carried.has(against.id));
    carried.add(id);
    return follows ? [] : [id];
  });
}

function newLinesFor({ figure, moment, object, placement }: Dragged): NewLine[] {
  const { source, statements } = figure.program;
  const placedAgainst = figure.objects
    .flatMap(({ placements }) => placements)
    .filter(({ against, ...at }) => {
      const follows = against === object || (against && joinedBy(against).includes(object));
      return follows && hasReached(at, moment);
    });
  const placing = [placement, ...placedAgainst].flatMap(
    ({ lines: [line] }) => statements.find(({ to }) => line && to > line.from) ?? [],
  );
  return [...new Set(placing)].flatMap((statement): NewLine[] => {
    const path = pathAfter(figure, statement, object);
    const end = endOfLine(source, statement.to);
    return path ? [(call) => [insertAt(end, `\n${path}${call}`)]] : [];
  });
}

function dialSets({ figure, moment, object, placement }: Dragged): Record<Axis, Dial[][]> {
  const { program, measure, objects, work } = figure;
  const before = positionsAt(figure, moment);
  const kept = besidesPlace(figure);

  const nudge = (number: NumberLiteral): readonly Point[] => {
    for (const by of NUDGES) {
      const { from, value } = number;
      const whole = typeof value === "bigint" && Number.isInteger(by);
      const overrides = new Map([[from, whole ? value + BigInt(by) : Number(value) + by]]);
      try {
        const budget = { left: work * 3 + EXTRA_WORK };
        const next = runProgram(program, measure, { overrides, budget });
        if (besidesPlace(next) !== kept) continue;
        const points = shiftsBetween(before, positionsAt(next, moment))[object.id] ?? [];
        return points.map(({ x, y }) => ({ x: x / by, y: y / by }));
      } catch (thrown) {
        if (!(thrown instanceof Failure || thrown instanceof RangeError)) throw thrown;
      }
    }
    return [];
  };

  const depthOf = (number: Span) => placement.lines.findLastIndex((line) => isWithin(number, line));
  const placing = objects.flatMap((each) => each.placements.flatMap(({ lines }) => lines));
  const numbers = numbersToChange(program);
  const own = numbers.filter((number) => depthOf(number) >= 0);
  const shared = numbers
    .filter((number) => !placing.some((line) => isWithin(number, line)))
    .slice(0, SEARCH_WORK / work);
  const nudged = [...own, ...shared].map((number) => ({ number, points: nudge(number) }));

  const setsOf = (dials: Dial[]): Dial[][] => {
    const pairs = dials.flatMap((one, i) => dials.slice(i + 1).map((other) => [one, other]));
    return [...dials.map((dial) => [dial]), ...(before[object.id]?.length === 2 ? pairs : [])];
  };

  const setsFor = (axis: Axis): Dial[][] => {
    const dials = nudged.flatMap(({ number, points }) => {
      const rate = points.map((point) => point[axis]).find((each) => !isNear(each, 0));
      const isStraight = points.every(
        (point) =>
          isNear(point[OTHER[axis]], 0) &&
          [0, 1].some((each) => isNear(Math.abs(point[axis]), each)),
      );
      return rate !== undefined && isStraight ? [{ number, rate: Math.sign(rate) }] : [];
    });
    dials.sort((a, b) => depthOf(b.number) - depthOf(a.number) || b.rate - a.rate);
    const near = dials.filter(({ number }) => depthOf(number) >= 0);
    return [...setsOf(near), ...setsOf(dials.slice(near.length)), []];
  };
  return { x: setsFor("x"), y: setsFor("y") };
}
