import { frameAt } from "../../../animation/frame";
import { canMove, joinedBy, wholeOf } from "../../../language/moving";
import { type Box, SLIDE_BOX, union } from "../../../objects/boxes";
import { isLine } from "../../../objects/lines";
import { FigureObject, type Moment } from "../../../objects/object";
import { type Point, SLIDE_HEIGHT, SLIDE_WIDTH } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { type LineEnd, moveEnd } from "../adding/lines";
import { AXES, type Axis, dropAt, dropEach, type Move, tidy } from "../moving/drops";
import { type MovePlan, MoveRefusal, planAtOnce, planMoves } from "../moving/plan-move";
import { isNear } from "../moving/positions";
import { unitsAround } from "../moving/units";
import { changeSettings } from "./settings";
import { type Setting, settingOf } from "./ways";

export type Alignment = { axis: Axis; share: -0.5 | 0 | 0.5 };

export type Together = { moves: Move[]; by: Point };

export type Mover = {
  plan: MovePlan;
  refusal: (by: Point) => { reason: MoveRefusal; together: Together | null };
};

type Target = { ids: readonly number[]; at: Point };

const EDGE = 3;
const INNER_SLIDE: Box = {
  ...SLIDE_BOX,
  width: SLIDE_WIDTH - EDGE * 2,
  height: SLIDE_HEIGHT - EDGE * 2,
};
const LENGTHS = { x: "width", y: "height" } as const;
const SCALED: readonly Setting[] = ["width", "height", "radius", "size", "bend"];
const ENDS: readonly LineEnd[] = [0, 1];
const ROUNDING = 0.01;
const PLACES = 2;
const STILL: Point = { x: 0, y: 0 };

export function unitsIn(figure: Figure, picked: readonly FigureObject[]): FigureObject[][] {
  const left = new Set(picked.map(wholeOf).filter(canMove));
  const units: FigureObject[][] = [];
  for (const object of left) {
    const unit = unitsAround(figure, object)
      .map((each) => each.filter(canMove))
      .find((each) => each.length > 0 && each.every((one) => left.has(one)));
    units.push(unit ?? [object]);
    for (const each of unit ?? []) left.delete(each);
  }
  return units;
}

function planTogether(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
): Move[] | null {
  const ways = [
    picked.flatMap(joinedBy),
    picked.flatMap((one) => unitsAround(figure, one)[0] ?? []),
  ];
  for (const objects of ways) {
    const plan = planMoves(figure, objects, moment);
    if (plan.ok) return plan.moves;
  }
  return null;
}

export function moverFor(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  isAlone = false,
): Mover {
  const plan = planMoves(figure, picked, moment, isAlone);
  const reason = plan.ok ? MoveRefusal.ChangesMore : plan.reason;
  let moves: Move[] | null | undefined = reason === MoveRefusal.NotAlone ? null : undefined;
  return {
    plan,
    refusal: (by) => {
      if (moves === undefined) moves = planTogether(figure, picked, moment);
      return { reason, together: moves && { moves, by } };
    },
  };
}

export function alignObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  { axis, share }: Alignment,
): Figure | null {
  const placed = placedIn(figure, unitsIn(figure, picked), moment);
  const around = placed.length > 1 ? union(placed.map(({ box }) => box)) : INNER_SLIDE;
  const lineOf = (box: Box) => box[axis] + share * box[LENGTHS[axis]];
  const targets = placed.map(({ ids, box }) => ({
    ids,
    at: { x: box.x, y: box.y, [axis]: tidy(box[axis] + lineOf(around) - lineOf(box)) },
  }));
  return moveTo(figure, targets, moment);
}

export function spreadObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  axis: Axis,
): Figure | null {
  const placed = placedIn(figure, unitsIn(figure, picked), moment);
  const length = LENGTHS[axis];
  const around = union(placed.map(({ box }) => box));
  const filled = placed.reduce((sum, { box }) => sum + box[length], 0);
  const gap = (around[length] - filled) / (placed.length - 1);
  let next = around[axis] - around[length] / 2;
  const targets = placed
    .toSorted((one, other) => one.box[axis] - other.box[axis])
    .map(({ ids, box }) => {
      const at = { x: box.x, y: box.y, [axis]: tidy(next + box[length] / 2) };
      next += box[length] + gap;
      return { ids, at };
    });
  return moveTo(figure, targets, moment);
}

export function scaleObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  held: Point,
  by: number,
): Figure | null {
  const frame = frameAt(figure, moment);
  const scaled = ({ x, y }: Point) => ({
    x: Number((held.x + (x - held.x) * by).toFixed(PLACES)),
    y: Number((held.y + (y - held.y) * by).toFixed(PLACES)),
  });
  const wholes = [...new Set(picked.map(wholeOf))];
  const changes = wholes.flatMap((object) =>
    SCALED.flatMap((name) => {
      const value = settingOf(frame, object, name);
      const isScaled = typeof value === "number" && value !== 0;
      return isScaled ? [{ object, name, value: Number((value * by).toFixed(1)) }] : [];
    }),
  );
  const resized = changeSettings(figure, changes, moment);
  if (!resized) return null;
  let now = resized.figure;
  for (const { id, shape } of wholes) {
    if (!isLine(shape)) continue;
    for (const end of ENDS) {
      const [object, from] = [now.objects[id], frame[id]?.line?.ends[end]];
      if ([shape.start, shape.end][end] instanceof FigureObject || !object || !from) continue;
      const next = moveEnd(now, object, moment, end, scaled(from));
      if (!next) return null;
      now = next;
    }
  }
  const targets = wholes.flatMap(({ id, shape }) => {
    const box = frame[id]?.box;
    return box && !isLine(shape) ? [{ ids: [id], at: scaled(box) }] : [];
  });
  return moveTo(now, targets, moment);
}

export function layerFor(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  isFront: boolean,
): number | null {
  const wholes = new Set(picked.map(wholeOf));
  const seen = frameAt(figure, moment)
    .filter(({ visible, object }) => visible && !("chart" in object.shape))
    .map(({ object }) => object);
  const others = seen.filter((object) => !wholes.has(object));
  const side = isFront ? 1 : -1;
  const layers = others.map(({ shape }) => shape.layer * side);
  const outermost = Math.max(...layers);
  if (others.length === 0) return null;
  const nearest = others.filter(({ shape }) => shape.layer * side === outermost);
  const isPast = [...wholes].every(({ id }) =>
    nearest.every((other) => (id - other.id) * side > 0),
  );
  const layer = (isPast ? outermost : outermost + 1) * side;
  return [...wholes].every(({ shape }) => shape.layer * side >= layer * side) ? null : layer;
}

function placedIn(figure: Figure, units: readonly FigureObject[][], moment: Moment) {
  const frame = frameAt(figure, moment);
  return units.map((unit) => {
    const ids = unit.map(({ id }) => id);
    return { ids, box: union(ids.flatMap((id) => frame[id]?.box ?? [])) };
  });
}

function moveTo(figure: Figure, targets: readonly Target[], moment: Moment): Figure | null {
  const ways = [
    () => movedAtOnce(figure, targets, moment),
    () => movedTo(figure, targets, moment, false),
    () => movedTo(figure, targets, moment, true),
  ];
  for (const way of ways) {
    const moved = way();
    if (moved && targets.every((target) => isAt(moved, target, moment))) return moved;
  }
  return null;
}

function movedAtOnce(figure: Figure, targets: readonly Target[], moment: Moment): Figure | null {
  const shifts = new Map(
    targets.flatMap((target) => {
      const by = shiftTo(figure, target, moment);
      return target.ids.map((id) => [id, by] as const);
    }),
  );
  const picked = [...shifts.keys()].flatMap((id) => figure.objects[id] ?? []);
  const moves = planAtOnce(figure, picked, moment);
  return (moves && dropEach(moves, ({ id }) => shifts.get(id) ?? STILL)?.figure) ?? null;
}

function movedTo(
  figure: Figure,
  targets: readonly Target[],
  moment: Moment,
  isAlone: boolean,
): Figure | null {
  let now = figure;
  for (const { ids, at } of targets.toSorted(
    (one, other) => Math.min(...one.ids) - Math.min(...other.ids),
  )) {
    const by = shiftTo(now, { ids, at }, moment);
    if (AXES.every((axis) => isNear(by[axis], 0, ROUNDING))) continue;
    const objects = ids.flatMap((id) => now.objects[id] ?? []);
    const plan = planMoves(now, objects, moment, isAlone);
    const drop = plan.ok && plan.others === 0 ? dropAt(plan.moves, by) : null;
    if (!drop) return null;
    now = drop.figure;
  }
  return now;
}

function shiftTo(figure: Figure, { ids, at }: Target, moment: Moment): Point {
  const frame = frameAt(figure, moment);
  const box = union(ids.flatMap((id) => frame[id]?.box ?? []));
  return { x: at.x - box.x, y: at.y - box.y };
}

function isAt(figure: Figure, target: Target, moment: Moment): boolean {
  const by = shiftTo(figure, target, moment);
  return AXES.every((axis) => isNear(by[axis], 0, ROUNDING));
}
