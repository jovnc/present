import { rounded, type Outline } from "./paths";
import { ObjectKind } from "./shape";
import { definitionOf, Edge, type OutlinedKind, type ShapeDefinition, SHAPES } from "./shapes";
import type { Point } from "./slide";

type Boundary = Edge | readonly Point[];

export function outlineOf(kind: OutlinedKind, width: number, height: number): Outline {
  const shape: ShapeDefinition = SHAPES[kind];
  const [right, bottom] = [width / 2, height / 2];
  return "corners" in shape
    ? { edge: rounded(shape.corners.map(({ x, y }) => ({ x: x * right, y: y * bottom }))) }
    : shape.curve(right, bottom);
}

export function labelShift(kind: ObjectKind, height: number): number {
  return (definitionOf(kind)?.labelShift ?? 0) * height;
}

export function boundaryOf(kind: ObjectKind, purpose: "arrowsMeet" | "fills"): Boundary {
  const shape = definitionOf(kind);
  if (!shape) return kind === ObjectKind.Pie ? Edge.Oval : Edge.Box;
  return "corners" in shape ? shape.corners : shape[purpose];
}

export function reachOf(boundary: Boundary, width: number, height: number, toward: Point): number {
  const across = width / 2;
  const down = height / 2;
  if (typeof boundary !== "string") {
    const edges = boundary.map(({ x, y }) => ({ x: x * across, y: y * down }));
    return Math.max(
      0,
      ...edges.map((from, index) =>
        crossing(from, edges[(index + 1) % edges.length] ?? from, toward),
      ),
    );
  }
  if (boundary === Edge.Oval) return 1 / Math.hypot(toward.x / across, toward.y / down);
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
