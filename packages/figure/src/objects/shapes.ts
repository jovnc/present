import { arc, type Outline, oval, plate, rounded } from "./paths";
import { ObjectKind, type Shape } from "./shape";
import type { Point } from "./slide";

export enum Edge {
  Box = "box",
  Oval = "oval",
}

export type ShapeDefinition = {
  width: number;
  height: number;
  words: readonly [across: number, down: number];
  labelShift?: number;
} & (
  | { corners: readonly Point[] }
  | { curve: (right: number, bottom: number) => Outline; arrowsMeet: Edge; fills: Edge }
);

const STAR_POINTS = 5;
const STAR_WAIST = 0.45;
const RIM = 0.16;
const FOLD = 0.24;
const TAIL = 0.2;

const PUFFS: Point[] = [
  { x: -0.62, y: 0.86 },
  { x: -0.78, y: 0.02 },
  { x: -0.36, y: -0.56 },
  { x: 0.34, y: -0.62 },
  { x: 0.76, y: -0.04 },
  { x: 0.66, y: 0.86 },
];

export const SHAPES = {
  [ObjectKind.Box]: {
    width: 20,
    height: 12,
    words: [0.92, 0.92],
    curve: (right, bottom) => ({ edge: plate(right, -bottom, bottom, 1) }),
    arrowsMeet: Edge.Box,
    fills: Edge.Box,
  },
  [ObjectKind.Pill]: {
    width: 20,
    height: 8,
    words: [0.86, 0.92],
    curve: (right, bottom) => ({ edge: plate(right, -bottom, bottom, Math.min(right, bottom)) }),
    arrowsMeet: Edge.Box,
    fills: Edge.Oval,
  },
  [ObjectKind.Ellipse]: {
    width: 20,
    height: 12,
    words: [0.84, 0.74],
    curve: oval,
    arrowsMeet: Edge.Oval,
    fills: Edge.Oval,
  },
  [ObjectKind.Triangle]: {
    width: 16,
    height: 14,
    words: [0.56, 0.46],
    labelShift: 0.16,
    corners: cornersOf([0, -1], [1, 1], [-1, 1]),
  },
  [ObjectKind.Diamond]: {
    width: 22,
    height: 16,
    words: [0.66, 0.56],
    corners: cornersOf([0, -1], [1, 0], [0, 1], [-1, 0]),
  },
  [ObjectKind.Hexagon]: {
    width: 20,
    height: 14,
    words: [0.8, 0.88],
    corners: cornersOf([-0.5, -1], [0.5, -1], [1, 0], [0.5, 1], [-0.5, 1], [-1, 0]),
  },
  [ObjectKind.Star]: {
    width: 14,
    height: 14,
    words: [0.5, 0.44],
    labelShift: 0.05,
    corners: starCorners(),
  },
  [ObjectKind.Chevron]: {
    width: 22,
    height: 10,
    words: [0.66, 0.92],
    corners: cornersOf([-1, -1], [0.6, -1], [1, 0], [0.6, 1], [-1, 1], [-0.6, 0]),
  },
  [ObjectKind.Cylinder]: {
    width: 14,
    height: 16,
    words: [0.88, 0.56],
    labelShift: 0.12,
    curve: cylinder,
    arrowsMeet: Edge.Box,
    fills: Edge.Oval,
  },
  [ObjectKind.Cloud]: {
    width: 22,
    height: 14,
    words: [0.76, 0.58],
    labelShift: 0.06,
    curve: cloud,
    arrowsMeet: Edge.Oval,
    fills: Edge.Oval,
  },
  [ObjectKind.Bubble]: {
    width: 24,
    height: 14,
    words: [0.92, 0.72],
    labelShift: -TAIL / 2,
    curve: bubble,
    arrowsMeet: Edge.Box,
    fills: Edge.Oval,
  },
  [ObjectKind.Page]: {
    width: 14,
    height: 18,
    words: [0.86, 0.72],
    curve: page,
    arrowsMeet: Edge.Box,
    fills: Edge.Oval,
  },
} as const satisfies Partial<Record<ObjectKind, ShapeDefinition>>;

export type OutlinedKind = keyof typeof SHAPES;

type OutlinedShape = Extract<Shape, { kind: OutlinedKind }>;

export function isOutlined(kind: ObjectKind): kind is OutlinedKind {
  return Object.hasOwn(SHAPES, kind);
}

export function hasOutline(shape: Shape): shape is OutlinedShape {
  return isOutlined(shape.kind);
}

export function definitionOf(kind: ObjectKind): ShapeDefinition | null {
  if (kind === ObjectKind.Circle) return SHAPES[ObjectKind.Ellipse];
  return isOutlined(kind) ? SHAPES[kind] : null;
}

function cornersOf(...corners: [x: number, y: number][]): Point[] {
  return corners.map(([x, y]) => ({ x, y }));
}

function starCorners(): Point[] {
  const corners = Array.from({ length: STAR_POINTS * 2 }, (_, index) => {
    const angle = (index * Math.PI) / STAR_POINTS;
    const reach = index % 2 === 0 ? 1 : STAR_WAIST;
    return { x: Math.sin(angle) * reach, y: -Math.cos(angle) * reach };
  });
  const widest = Math.max(...corners.map(({ x }) => x));
  const lowest = Math.max(...corners.map(({ y }) => y));
  return corners.map(({ x, y }) => ({ x: x / widest, y: ((y + 1) / (lowest + 1)) * 2 - 1 }));
}

function cylinder(right: number, bottom: number): Outline {
  const rim = Math.min(bottom * 2 * RIM, right * 0.6);
  const [top, floor] = [rim - bottom, bottom - rim];
  return {
    edge: `M ${-right} ${top} ${arc(right, rim, right, top)} V ${floor} ${arc(right, rim, -right, floor)} Z`,
    inside: `M ${-right} ${top} ${arc(right, rim, right, top, 0)}`,
  };
}

function cloud(right: number, bottom: number): Outline {
  const [first, ...others] = PUFFS.map(({ x, y }) => ({ x: x * right, y: y * bottom }));
  if (!first) return { edge: "" };
  const puffs = others.map(({ x, y }, index) => {
    const from = others[index - 1] ?? first;
    const reach = Math.hypot((x - from.x) / right, (y - from.y) / bottom) * 0.56;
    return arc(reach * right, reach * bottom, x, y);
  });
  return { edge: `M ${first.x} ${first.y} ${puffs.join(" ")} Z` };
}

function bubble(right: number, bottom: number): Outline {
  const floor = bottom - bottom * 2 * TAIL;
  const tail = `H ${-right * 0.25} L ${-right * 0.56} ${bottom} L ${-right * 0.58} ${floor}`;
  return { edge: plate(right, -bottom, floor, 1.6, tail) };
}

function page(right: number, bottom: number): Outline {
  const fold = Math.min(right, bottom) * 2 * FOLD;
  const edge = rounded([
    { x: -right, y: -bottom },
    { x: right - fold, y: -bottom },
    { x: right, y: -bottom + fold },
    { x: right, y: bottom },
    { x: -right, y: bottom },
  ]);
  return { edge, inside: `M ${right - fold} ${-bottom} v ${fold} h ${fold}` };
}
