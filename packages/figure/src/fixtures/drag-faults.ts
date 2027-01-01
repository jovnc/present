import { run } from ".";
import { frameAt } from "../animation/frame";
import { dropAt, type Move, snapBy } from "../editing/slide/moving/drops";
import { planMoves } from "../editing/slide/moving/plan-move";
import { unitsAround } from "../editing/slide/moving/units";
import { wholeOf } from "../language/moving";
import { isJoined } from "../objects/lines";
import type { FigureObject, Moment, Placement } from "../objects/object";
import type { Point } from "../objects/slide";
import type { Figure } from "../run";

const DROPS: Point[] = [
  { x: 6, y: 4 },
  { x: -3.3, y: 1.2 },
];

export function faultsIn(figure: Figure, alone: boolean): string[] {
  const looks = looksOf(figure);
  return placementsIn(figure).flatMap(({ object, moment, against }) => {
    const name = `${object.shape.kind} "${object.look.text}" in step ${moment.step}`;
    const plan = planMoves(figure, rowed(figure, object, alone), moment, alone);
    if (!plan.ok) return alone ? [] : [`${name}: ${plan.reason}`];
    return DROPS.flatMap((by) =>
      faultsOf(figure, plan.moves, { object, moment, against }, by, looks).map(
        (fault) => `${name} by ${by.x}, ${by.y}: ${fault}`,
      ),
    );
  });
}

export function rowed(
  figure: Figure,
  object: FigureObject,
  alone: boolean,
): readonly FigureObject[] {
  return alone ? [object] : (unitsAround(figure, object)[0] ?? []);
}

type Placed = { object: FigureObject; moment: Moment; against: FigureObject | null };

function placementsIn(figure: Figure): Placed[] {
  const seen = new Set<Placement>();
  return [...figure.stepLengths.keys()].flatMap((step) => {
    const moment = { step, seconds: Infinity };
    return frameAt(figure, moment).flatMap(({ object, visible, look }) => {
      const placement = object.placements.findLast((each) => each.step <= step);
      if (!placement || seen.has(placement) || !visible || look.opacity === 0) return [];
      seen.add(placement);
      return [{ object, moment, against: placement.against }];
    });
  });
}

function faultsOf(
  figure: Figure,
  planned: readonly Move[],
  { object: dragged, moment, against }: Placed,
  exactly: Point,
  looks: string,
): string[] {
  const [first] = planned;
  const by = first ? snapBy(first, exactly) : exactly;
  const drop = dropAt(planned, by);
  if (!drop) return ["is refused"];

  const after = run(drop.figure.program.source);
  const moves = new Set(planned.flatMap((move) => [...move.moves]));
  const places = placesAt(after, moment);
  const shifts = placesAt(figure, moment).map(({ object, axis, at }, index) => ({
    object,
    axis,
    by: (places[index]?.at ?? Number.NaN) - at,
  }));
  const mine = shifts.filter(({ object }) => object === dragged);
  const own = new Map(mine.map((shift) => [shift.axis, shift.by]));
  const moved = shifts.filter((shift) => !isNear(shift.by, 0));
  const faults = {
    "lands elsewhere": mine.some((shift) => !isNear(shift.by, by[shift.axis])),
    "moves things unevenly": moved.some((shift) => !isNear(shift.by, own.get(shift.axis) ?? 0)),
    "moves more than it says": moved.some(({ object }) => !moves.has(object.id)),
    "moves what it sits against": moved.some(({ object }) => wholeOf(object) === against),
    "changes a look or a time": looksOf(after) !== looks,
  };
  return Object.entries(faults).flatMap(([fault, isFound]) => (isFound ? [fault] : []));
}

function placesAt(figure: Figure, moment: Moment) {
  return frameAt(figure, moment).flatMap(({ object, box, line }) => {
    const { shape } = object;
    const follows = "start" in shape && isJoined(shape);
    const points = follows ? [] : (line?.ends ?? [box]);
    return points.flatMap(({ x, y }) => [
      { object, axis: "x" as const, at: x },
      { object, axis: "y" as const, at: y },
    ]);
  });
}

function looksOf(figure: Figure): string {
  const { stepLengths } = figure;
  const frames = stepLengths.flatMap((length, step) =>
    [length / 2, length].map((seconds) =>
      frameAt(figure, { step, seconds }).map(({ visible, look, blends, pulse, box, line }) => ({
        visible,
        look: { ...look, x: 0, y: 0 },
        blends,
        pulse,
        size: line ? null : [box.width, box.height],
      })),
    ),
  );
  return JSON.stringify({ stepLengths, frames });
}

function isNear(one: number, other: number, within = 0): boolean {
  return Math.abs(one - other) <= within + 1e-6;
}
