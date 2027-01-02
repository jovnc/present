import type { Box, BoxOf } from "./boxes";
import { FigureObject } from "./object";
import { boundaryOf, reachOf } from "./outlines";
import { type End, type Look, ObjectKind, type Shape } from "./shape";
import type { Point } from "./slide";
import { rotationOf, turned } from "./turning";

export type LineShape = Extract<Shape, { kind: ObjectKind.Line | ObjectKind.Arrow }>;

export type Curve = { ends: [Point, Point]; pull: Point; middle: Point };

const GAP = 0.6;
const GAP_FROM_WORDS = 1;
const WORDS: readonly ObjectKind[] = [ObjectKind.Text, ObjectKind.Code, ObjectKind.Icon];
const HALVINGS = 20;
const SHORTEST = 0.001;

export function isLine(shape: Shape): shape is LineShape {
  return shape.kind === ObjectKind.Line || shape.kind === ObjectKind.Arrow;
}

export function isJoined({ start, end }: LineShape): boolean {
  return start instanceof FigureObject || end instanceof FigureObject;
}

export function curveOf(shape: LineShape, look: Look, known: BoxOf): Curve {
  const [first, last] = centresOf(shape, look, known);
  const pull = middleOf(first, last, shape.bend * 2);
  const at = (amount: number) => pointOn({ ends: [first, last], pull }, amount);
  const from = leavesAt(shape.start, known, at);
  const end = 1 - leavesAt(shape.end, known, (amount) => at(1 - amount));
  const to = Math.max(from + SHORTEST, end);
  return {
    ends: [at(from), at(to)],
    pull: between(between(first, pull, from), between(pull, last, from), to),
    middle: at(Math.min(Math.max(from, 0.5), to)),
  };
}

export function pointOn({ ends: [from, to], pull }: Pick<Curve, "ends" | "pull">, amount: number) {
  return between(between(from, pull, amount), between(pull, to, amount), amount);
}

export function bendToward(shape: LineShape, look: Look, known: BoxOf, to: Point): number {
  const [first, last] = centresOf(shape, look, known);
  const [middle, side] = [middleOf(first, last, 0), middleOf(first, last, 1)];
  return (to.x - middle.x) * (side.x - middle.x) + (to.y - middle.y) * (side.y - middle.y);
}

export function between(from: Point, to: Point, amount: number): Point {
  return { x: from.x + (to.x - from.x) * amount, y: from.y + (to.y - from.y) * amount };
}

function centresOf(shape: LineShape, { x, y }: Look, known: BoxOf): [Point, Point] {
  const { start, end } = shape;
  if (start instanceof FigureObject || end instanceof FigureObject) {
    return [centreOf(start, known), centreOf(end, known)];
  }
  return [
    { x, y },
    { x: x + end.x - start.x, y: y + end.y - start.y },
  ];
}

function centreOf(end: End, known: BoxOf): Point {
  return end instanceof FigureObject ? known(end) : end;
}

function middleOf(start: Point, end: Point, bend: number): Point {
  const length = Math.hypot(end.x - start.x, end.y - start.y) || 1;
  return {
    x: (start.x + end.x) / 2 + ((end.y - start.y) / length) * bend,
    y: (start.y + end.y) / 2 - ((end.x - start.x) / length) * bend,
  };
}

function leavesAt(end: End, known: BoxOf, at: (amount: number) => Point): number {
  if (!(end instanceof FigureObject)) return 0;
  const isInside = (amount: number) => holds(end.shape, known(end), at(amount));
  let [inside, outside] = isInside(0.5) && !isInside(1) ? [0.5, 1] : [0, 0.5];
  for (let count = 0; count < HALVINGS; count += 1) {
    const middle = (inside + outside) / 2;
    if (isInside(middle)) inside = middle;
    else outside = middle;
  }
  return outside;
}

function holds(shape: Shape, box: Box, point: Point): boolean {
  const { kind } = shape;
  const { x, y } = turned(point, box, -rotationOf(shape));
  const gap = WORDS.includes(kind) ? GAP_FROM_WORDS : GAP;
  const distance = Math.hypot(x - box.x, y - box.y);
  if (distance === 0) return true;
  const toward = { x: (x - box.x) / distance, y: (y - box.y) / distance };
  const boundary = boundaryOf(kind, "arrowsMeet");
  return distance < reachOf(boundary, box.width + gap * 2, box.height + gap * 2, toward);
}
