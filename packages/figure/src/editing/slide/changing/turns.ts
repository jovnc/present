import type { Point } from "../../../objects/slide";
import { withinTurn } from "../../../objects/turning";

const QUARTER = 90;
const STICKS = 3;
const STEP = 15;

export function rotationDragged(
  rotation: number,
  center: Point,
  from: Point,
  to: Point,
  isStepped: boolean,
): number {
  const free = rotation + angleTo(center, to) - angleTo(center, from);
  if (isStepped) return withinTurn(Math.round(free / STEP) * STEP);
  const quarter = Math.round(free / QUARTER) * QUARTER;
  return withinTurn(Math.abs(free - quarter) <= STICKS ? quarter : Math.round(free));
}

function angleTo(center: Point, { x, y }: Point): number {
  return (Math.atan2(y - center.y, x - center.x) * 180) / Math.PI;
}
