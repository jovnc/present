import {
  type Box,
  type Drawn,
  type FigureObject,
  type Move,
  type Point,
  SLIDE_CENTER,
  snapBy,
  tidyBy,
  union,
} from "@present/figure";

import { seenIn } from "../model/selection";

export type Guide = { axis: keyof Point; at: number; from: number; to: number };

type Snap = { by: number; guide: Guide | null };

type Line = { at: number; along: readonly number[] };

const REACH = 0.7;
const MIDDLE = [0];
const EDGES = [-0.5, 0.5];
const ACROSS = { x: "y", y: "x" } as const;
const LENGTHS = { x: "width", y: "height" } as const;

export function snapMove(
  frame: readonly Drawn[],
  ids: readonly number[],
  moves: readonly Move[],
  by: Point,
  isSnapping: boolean,
): { by: Point; guides: Guide[] } {
  const moving = union(ids.flatMap((id) => frame[id]?.box ?? []));
  const isMoving = ({ id }: FigureObject) => moves.some((move) => move.moves.has(id));
  const others = seenIn(frame)
    .filter(({ object, line }) => !line && !("chart" in object.shape) && !isMoving(object))
    .map(({ box }) => box);
  const [first] = moves;
  const even = first && isSnapping ? snapBy(first, by) : by;
  const snap = (axis: Guide["axis"]): Snap => {
    if (by[axis] === 0) return { by: 0, guide: null };
    const snapped = isSnapping ? snapToOthers(axis, moving, others, by[axis]) : null;
    return snapped ?? { by: even[axis], guide: null };
  };
  const [across, down] = [snap("x"), snap("y")];
  const snappedBy = { x: across.by, y: down.by };
  return {
    by: first ? tidyBy(first, snappedBy) : snappedBy,
    guides: [across.guide, down.guide].flatMap((guide) => guide ?? []),
  };
}

function snapToOthers(
  axis: Guide["axis"],
  moving: Box,
  others: readonly Box[],
  by: number,
): Snap | null {
  const across = ACROSS[axis];
  const linesOf = (shares: readonly number[]): Line[] =>
    others.flatMap((box) =>
      shares.map((share) => ({ at: placeIn(box, axis, share), along: edgesOf(box, across) })),
    );
  const closest = (shares: readonly number[], lines: readonly Line[]) =>
    shares
      .flatMap((share) =>
        lines.map((line) => ({ ...line, by: line.at - placeIn(moving, axis, share) })),
      )
      .filter((line) => Math.abs(line.by - by) <= REACH)
      .toSorted((one, other) => Math.abs(one.by - by) - Math.abs(other.by - by))[0];
  const slide = { at: SLIDE_CENTER[axis], along: [0, SLIDE_CENTER[across] * 2] };
  const nearest = closest(MIDDLE, [slide, ...linesOf(MIDDLE)]) ?? closest(EDGES, linesOf(EDGES));
  if (!nearest) return null;
  const spots = [...nearest.along, ...edgesOf(moving, across)];
  const guide = { axis, at: nearest.at, from: Math.min(...spots), to: Math.max(...spots) };
  return { by: nearest.by, guide };
}

function edgesOf(box: Box, axis: Guide["axis"]): number[] {
  return EDGES.map((share) => placeIn(box, axis, share));
}

function placeIn(box: Box, axis: Guide["axis"], share: number): number {
  return box[axis] + share * box[LENGTHS[axis]];
}
