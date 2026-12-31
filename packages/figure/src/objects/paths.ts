import type { Point } from "./slide";

export type Outline = { edge: string; inside?: string };

const ROUNDING = 0.9;

export function arc(rx: number, ry: number, x: number, y: number, sweep = 1): string {
  return `A ${rx} ${ry} 0 0 ${sweep} ${x} ${y}`;
}

export function oval(right: number, bottom: number): Outline {
  const halves = [right, -right].map((x) => arc(right, bottom, x, 0)).join(" ");
  return { edge: `M ${-right} 0 ${halves} Z` };
}

export function plate(
  right: number,
  top: number,
  floor: number,
  corner: number,
  tail = "",
): string {
  const r = Math.min(corner, right, (floor - top) / 2);
  return [
    `M ${-right + r} ${top} H ${right - r} ${arc(r, r, right, top + r)}`,
    `V ${floor - r} ${arc(r, r, right - r, floor)} ${tail}`,
    `H ${-right + r} ${arc(r, r, -right, floor - r)}`,
    `V ${top + r} ${arc(r, r, -right + r, top)} Z`,
  ].join(" ");
}

export function rounded(corners: readonly Point[]): string {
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
