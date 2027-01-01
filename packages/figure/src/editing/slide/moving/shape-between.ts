import { ObjectKind } from "../../../objects/shape";
import type { Point } from "../../../objects/slide";
import type { NewObject } from "../../program/write";
import { onGrid } from "./places";

const SMALLEST = 1;

export function shapeBetween(
  made: NewObject,
  start: Point,
  end: Point,
  isEven: boolean,
): { made: NewObject; at: Point } {
  const [from, to] = [onGrid(start), onGrid(end)];
  const [across, down] = [to.x - from.x, to.y - from.y];
  const longest = Math.max(Math.abs(across), Math.abs(down));
  const isSquare = isEven || made.kind === ObjectKind.Circle;
  const sizeOf = (length: number) => Math.max(SMALLEST, isSquare ? longest : Math.abs(length));
  const [width, height] = [sizeOf(across), sizeOf(down)];
  const at = {
    x: from.x + (Math.sign(across) * width) / 2,
    y: from.y + (Math.sign(down) * height) / 2,
  };
  const settings: NewObject["settings"] =
    made.kind === ObjectKind.Circle ? { radius: width / 2 } : { width, height };
  return { made: { ...made, settings }, at };
}
