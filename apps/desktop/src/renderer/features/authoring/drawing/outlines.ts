import { CORNERS, ObjectKind, onCircle, type Point } from "@present/figure";

export type Outline = { edge: string; inside?: string };

const ROUNDING = 0.9;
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

const LABEL_SHIFTS: Partial<Record<ObjectKind, number>> = {
  [ObjectKind.Triangle]: 0.16,
  [ObjectKind.Star]: 0.05,
  [ObjectKind.Cylinder]: 0.12,
  [ObjectKind.Cloud]: 0.06,
  [ObjectKind.Bubble]: -TAIL / 2,
};

const CURVED: Partial<Record<ObjectKind, (right: number, bottom: number) => Outline>> = {
  [ObjectKind.Pill]: (right, bottom) => ({
    edge: plate(right, -bottom, bottom, Math.min(right, bottom)),
  }),
  [ObjectKind.Circle]: oval,
  [ObjectKind.Ellipse]: oval,
  [ObjectKind.Cylinder]: (right, bottom) => {
    const rim = Math.min(bottom * 2 * RIM, right * 0.6);
    const [top, floor] = [rim - bottom, bottom - rim];
    return {
      edge: `M ${-right} ${top} ${arc(right, rim, right, top)} V ${floor} ${arc(right, rim, -right, floor)} Z`,
      inside: `M ${-right} ${top} ${arc(right, rim, right, top, 0)}`,
    };
  },
  [ObjectKind.Cloud]: (right, bottom) => ({ edge: cloud(right, bottom) }),
  [ObjectKind.Bubble]: (right, bottom) => {
    const floor = bottom - bottom * 2 * TAIL;
    const tail = `H ${-right * 0.25} L ${-right * 0.56} ${bottom} L ${-right * 0.58} ${floor}`;
    return { edge: plate(right, -bottom, floor, 1.6, tail) };
  },
  [ObjectKind.Page]: (right, bottom) => {
    const fold = Math.min(right, bottom) * 2 * FOLD;
    const edge = rounded([
      { x: -right, y: -bottom },
      { x: right - fold, y: -bottom },
      { x: right, y: -bottom + fold },
      { x: right, y: bottom },
      { x: -right, y: bottom },
    ]);
    return { edge, inside: `M ${right - fold} ${-bottom} v ${fold} h ${fold}` };
  },
};

export function outlineOf(kind: ObjectKind, width: number, height: number): Outline {
  const [right, bottom] = [width / 2, height / 2];
  const corners = CORNERS[kind]?.map(({ x, y }) => ({ x: x * right, y: y * bottom }));
  if (corners) return { edge: rounded(corners) };
  return CURVED[kind]?.(right, bottom) ?? { edge: plate(right, -bottom, bottom, 1) };
}

export function labelShift(kind: ObjectKind, height: number): number {
  return (LABEL_SHIFTS[kind] ?? 0) * height;
}

export function slicePath(center: Point, radius: number, from: number, to: number): string {
  const { x: across, y: down } = center;
  if (to - from >= 1) {
    const halves = [across + radius, across - radius].map((x) => arc(radius, radius, x, down));
    return `M ${across - radius} ${down} ${halves.join(" ")} Z`;
  }
  const [start, end] = [from, to].map((turn) => {
    const { x, y } = onCircle(center, radius, turn);
    return `${x} ${y}`;
  });
  const isLarge = to - from > 0.5 ? 1 : 0;
  return `M ${across} ${down} L ${start} A ${radius} ${radius} 0 ${isLarge} 1 ${end} Z`;
}

function arc(rx: number, ry: number, x: number, y: number, sweep = 1): string {
  return `A ${rx} ${ry} 0 0 ${sweep} ${x} ${y}`;
}

function oval(right: number, bottom: number): Outline {
  const halves = [right, -right].map((x) => arc(right, bottom, x, 0)).join(" ");
  return { edge: `M ${-right} 0 ${halves} Z` };
}

function plate(right: number, top: number, floor: number, corner: number, tail = ""): string {
  const r = Math.min(corner, right, (floor - top) / 2);
  return [
    `M ${-right + r} ${top} H ${right - r} ${arc(r, r, right, top + r)}`,
    `V ${floor - r} ${arc(r, r, right - r, floor)} ${tail}`,
    `H ${-right + r} ${arc(r, r, -right, floor - r)}`,
    `V ${top + r} ${arc(r, r, -right + r, top)} Z`,
  ].join(" ");
}

function cloud(right: number, bottom: number): string {
  const [first, ...others] = PUFFS.map(({ x, y }) => ({ x: x * right, y: y * bottom }));
  if (!first) return "";
  const puffs = others.map(({ x, y }, index) => {
    const from = others[index - 1] ?? first;
    const reach = Math.hypot((x - from.x) / right, (y - from.y) / bottom) * 0.56;
    return arc(reach * right, reach * bottom, x, y);
  });
  return `M ${first.x} ${first.y} ${puffs.join(" ")} Z`;
}

function rounded(corners: readonly Point[]): string {
  const steps = corners.map((corner, index) => {
    const before = corners.at(index - 1) ?? corner;
    const after = corners[(index + 1) % corners.length] ?? corner;
    const from = toward(corner, before);
    const to = toward(corner, after);
    return `${index === 0 ? "M" : "L"} ${from.x} ${from.y} Q ${corner.x} ${corner.y} ${to.x} ${to.y}`;
  });
  return `${steps.join(" ")} Z`;
}

function toward(from: Point, to: Point): Point {
  const distance = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const share = Math.min(ROUNDING / distance, 0.5);
  return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}
