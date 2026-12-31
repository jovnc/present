import { ObjectKind } from "./shape";
import type { Point } from "./slide";

const STAR_POINTS = 5;
const STAR_WAIST = 0.45;

const ROUND = new Set([ObjectKind.Circle, ObjectKind.Ellipse, ObjectKind.Cloud, ObjectKind.Pie]);

export const CORNERS: Partial<Record<ObjectKind, readonly Point[]>> = {
  [ObjectKind.Triangle]: cornersOf([0, -1], [1, 1], [-1, 1]),
  [ObjectKind.Diamond]: cornersOf([0, -1], [1, 0], [0, 1], [-1, 0]),
  [ObjectKind.Hexagon]: cornersOf([-0.5, -1], [0.5, -1], [1, 0], [0.5, 1], [-0.5, 1], [-1, 0]),
  [ObjectKind.Chevron]: cornersOf([-1, -1], [0.6, -1], [1, 0], [0.6, 1], [-1, 1], [-0.6, 0]),
  [ObjectKind.Star]: starCorners(),
};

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

export function reachOf(kind: ObjectKind, width: number, height: number, toward: Point): number {
  const across = width / 2;
  const down = height / 2;
  const corners = CORNERS[kind];
  if (corners) {
    const edges = corners.map(({ x, y }) => ({ x: x * across, y: y * down }));
    return Math.max(
      0,
      ...edges.map((from, index) =>
        crossing(from, edges[(index + 1) % edges.length] ?? from, toward),
      ),
    );
  }
  if (ROUND.has(kind)) return 1 / Math.hypot(toward.x / across, toward.y / down);
  return Math.min(
    across / Math.abs(toward.x || Number.EPSILON),
    down / Math.abs(toward.y || Number.EPSILON),
  );
}

function crossing(from: Point, to: Point, toward: Point): number {
  const edge = { x: to.x - from.x, y: to.y - from.y };
  const slant = toward.x * edge.y - toward.y * edge.x;
  if (slant === 0) return 0;
  const along = (from.x * toward.y - from.y * toward.x) / slant;
  const isOnEdge = along >= 0 && along <= 1;
  return isOnEdge ? (from.x * edge.y - from.y * edge.x) / slant : 0;
}
