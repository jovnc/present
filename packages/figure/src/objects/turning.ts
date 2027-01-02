import type { Shape } from "./shape";
import type { Point } from "./slide";

const WHOLE_TURN = 360;

export function rotationOf(shape: Shape): number {
  return "rotation" in shape ? shape.rotation % WHOLE_TURN : 0;
}

export function withinTurn(degrees: number): number {
  const within = ((degrees % WHOLE_TURN) + WHOLE_TURN) % WHOLE_TURN;
  return (Math.round(within * 10) / 10) % WHOLE_TURN;
}

export function turned({ x, y }: Point, around: Point, degrees: number): Point {
  if (degrees === 0) return { x, y };
  const angle = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const [across, down] = [x - around.x, y - around.y];
  return { x: around.x + across * cos - down * sin, y: around.y + across * sin + down * cos };
}
