import type { Drawn } from "../../../animation/frame";
import { seenIn } from "../../../animation/frame";
import { type Box, union } from "../../../objects/boxes";
import type { FigureObject } from "../../../objects/object";
import { CENTER as SLIDE_CENTER, type Point } from "../../../objects/slide";
import { rotationOf } from "../../../objects/turning";
import { type Move, snapBy, tidyBy } from "./drops";
import { GRID } from "./places";

type Axis = keyof Point;

export type Grip = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

export type Guide = { axis: Axis; at: number; from: number; to: number };

type Spot = { by: number; guides: Guide[] };

const REACH = 0.7;
const FINE = 0.01;
const BESIDE = 1;
const MIDDLE = [0];
const EDGES = [-0.5, 0.5];
const ACROSS = { x: "y", y: "x" } as const;
const LENGTHS = { x: "width", y: "height" } as const;

export function snapMove(
  frame: readonly Drawn[],
  ids: readonly number[],
  moves: readonly Move[],
  by: Point,
): { by: Point; guides: Guide[] } {
  const moving = union(ids.flatMap((id) => frame[id]?.box ?? []));
  const others = boxesBeside(frame, ({ id }) => moves.some((move) => move.moves.has(id)));
  const [first] = moves;
  const even = first ? snapBy(first, by) : by;
  const snap = (axis: Axis): Spot => {
    if (by[axis] === 0) return { by: 0, guides: [] };
    return snapToOthers(axis, moving, others, by) ?? { by: even[axis], guides: [] };
  };
  const [across, down] = [snap("x"), snap("y")];
  const snappedBy = { x: across.by, y: down.by };
  return {
    by: first ? tidyBy(first, snappedBy) : snappedBy,
    guides: [...across.guides, ...down.guides],
  };
}

export function snapResize(
  frame: readonly Drawn[],
  { id, parts, shape }: FigureObject,
  grip: Grip,
  to: Point,
): { to: Point; grid: Point; guides: Guide[] } {
  const box = frame[id]?.box;
  const isRound = "radius" in shape;
  const isUpright = rotationOf(shape) === 0;
  if (!box || !isUpright || !(isRound || "width" in shape)) {
    return { to, grid: { x: GRID, y: GRID }, guides: [] };
  }
  const others = boxesBeside(frame, (each) => each.id === id || parts.includes(each));
  const heldAt = (axis: Axis) => box[axis] - (grip[axis] * box[LENGTHS[axis]]) / 2;
  const reach = (axis: Axis) => (to[axis] - heldAt(axis)) * grip[axis];
  const longer = reach("x") > reach("y") ? "x" : "y";
  const snap = (axis: Axis) => {
    if (isRound && axis !== longer) return { to: heldAt(axis), grid: GRID, guides: [] };
    const spot = grip[axis] !== 0 ? sizeLikeOthers(axis, box, grip[axis], others, to) : null;
    return { to: to[axis] + (spot?.by ?? 0), grid: spot ? FINE : GRID, guides: spot?.guides ?? [] };
  };
  const [across, down] = [snap("x"), snap("y")];
  return {
    to: { x: across.to, y: down.to },
    grid: { x: across.grid, y: down.grid },
    guides: [...across.guides, ...down.guides],
  };
}

function boxesBeside(frame: readonly Drawn[], isOwn: (object: FigureObject) => boolean): Box[] {
  return seenIn(frame)
    .filter(({ object, line }) => !line && !("chart" in object.shape) && !isOwn(object))
    .map(({ box }) => box);
}

function snapToOthers(axis: Axis, moving: Box, others: readonly Box[], by: Point): Spot | null {
  const across = ACROSS[axis];
  const linedUp = (shares: readonly number[], boxes: readonly Box[]) =>
    boxes.flatMap((box) =>
      shares.flatMap((share) =>
        shares.map((own) => {
          const at = placeIn(box, axis, share);
          const guide = { axis, at, ...reachOf(across, box, moving) };
          return { by: at - placeIn(moving, axis, own), guides: [guide] };
        }),
      ),
    );
  const slide = { ...SLIDE_CENTER, width: SLIDE_CENTER.x * 2, height: SLIDE_CENTER.y * 2 };
  return (
    closest(linedUp(MIDDLE, [slide, ...others]), by[axis]) ??
    closest(linedUp(EDGES, others), by[axis]) ??
    closest(evenlySpaced(axis, moving, others, by), by[axis])
  );
}

function evenlySpaced(axis: Axis, moving: Box, others: readonly Box[], by: Point): Spot[] {
  const across = ACROSS[axis];
  const at = moving[across] + by[across];
  const inRow = others
    .filter((box) => startOf(box, across) < at && at < endOf(box, across))
    .toSorted((one, other) => one[axis] - other[axis]);
  const size = moving[LENGTHS[axis]];
  const between = (from: number, to: number): Guide => ({ axis: across, at, from, to });
  return inRow.slice(1).flatMap((after, index) => {
    const before = inRow[index];
    if (!before) return [];
    const [left, right] = [endOf(before, axis), startOf(after, axis)];
    const [gap, room] = [right - left, (right - left - size) / 2];
    if (gap <= 0) return [];
    const [first, last] = [startOf(before, axis), endOf(after, axis)];
    const own = startOf(moving, axis);
    return [
      ...(room > 0
        ? [
            {
              by: left + room - own,
              guides: [between(left, left + room), between(right - room, right)],
            },
          ]
        : []),
      { by: first - gap - size - own, guides: [between(first - gap, first), between(left, right)] },
      { by: last + gap - own, guides: [between(left, right), between(last, last + gap)] },
    ];
  });
}

function sizeLikeOthers(
  axis: Axis,
  box: Box,
  side: number,
  others: readonly Box[],
  to: Point,
): Spot | null {
  const across = ACROSS[axis];
  const held = box[axis] - (side * box[LENGTHS[axis]]) / 2;
  const edges = others.flatMap((other) =>
    EDGES.flatMap((share) => {
      const at = placeIn(other, axis, share);
      if ((at - held) * side <= 0) return [];
      return { by: at - to[axis], guides: [{ axis, at, ...reachOf(across, other, box) }] };
    }),
  );
  const sizes = others.map((other) => {
    const length = other[LENGTHS[axis]];
    const end = held + side * length;
    const under = (each: Box) => ({ axis: across, at: endOf(each, across) + BESIDE });
    return {
      by: end - to[axis],
      guides: [
        { ...under(other), from: startOf(other, axis), to: endOf(other, axis) },
        { ...under(box), from: Math.min(held, end), to: Math.max(held, end) },
      ],
    };
  });
  return closest(edges, 0) ?? closest(sizes, 0);
}

function closest(spots: readonly Spot[], to: number): Spot | null {
  const near = spots.filter(({ by }) => Math.abs(by - to) <= REACH);
  return near.toSorted((one, other) => Math.abs(one.by - to) - Math.abs(other.by - to))[0] ?? null;
}

function reachOf(axis: Axis, ...boxes: Box[]): { from: number; to: number } {
  return {
    from: Math.min(...boxes.map((box) => startOf(box, axis))),
    to: Math.max(...boxes.map((box) => endOf(box, axis))),
  };
}

function startOf(box: Box, axis: Axis): number {
  return placeIn(box, axis, -0.5);
}

function endOf(box: Box, axis: Axis): number {
  return placeIn(box, axis, 0.5);
}

function placeIn(box: Box, axis: Axis, share: number): number {
  return box[axis] + share * box[LENGTHS[axis]];
}
