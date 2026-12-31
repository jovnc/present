import { Face, LABEL_HEIGHT, LINE_HEIGHT, type Measure } from "./boxes";
import { ObjectKind, type Shape } from "./shape";

export type FittedWords = { rows: string[]; size: number };

type Room = { width: number; height: number };

const LARGEST = 4;
const LARGEST_IN_CELL = 3;
const LARGEST_LABEL = 2.6;
const SMALLEST = 1;
const SHRINK = 0.94;
const SHARES: Partial<Record<ObjectKind, readonly [across: number, down: number]>> = {
  [ObjectKind.Box]: [0.92, 0.92],
  [ObjectKind.Pill]: [0.86, 0.92],
  [ObjectKind.Circle]: [0.84, 0.74],
  [ObjectKind.Ellipse]: [0.84, 0.74],
  [ObjectKind.Triangle]: [0.56, 0.46],
  [ObjectKind.Diamond]: [0.66, 0.56],
  [ObjectKind.Hexagon]: [0.8, 0.88],
  [ObjectKind.Star]: [0.5, 0.44],
  [ObjectKind.Chevron]: [0.66, 0.92],
  [ObjectKind.Cylinder]: [0.88, 0.56],
  [ObjectKind.Cloud]: [0.76, 0.58],
  [ObjectKind.Bubble]: [0.92, 0.72],
  [ObjectKind.Page]: [0.86, 0.72],
  [ObjectKind.Cell]: [0.92, 0.92],
};

export function roomIn(shape: Shape): Room | null {
  const share = SHARES[shape.kind];
  if (!share) return null;
  const [across, down] = share;
  if ("width" in shape) return { width: shape.width * across, height: shape.height * down };
  return "radius" in shape
    ? { width: shape.radius * 2 * across, height: shape.radius * 2 * down }
    : null;
}

export function fitWords(shape: Shape, text: string, measure: Measure): FittedWords {
  const given = "size" in shape ? shape.size : undefined;
  const largest = shape.kind === ObjectKind.Cell ? LARGEST_IN_CELL : LARGEST;
  const room = roomIn(shape);
  if (!room) return { rows: text.split("\n"), size: given ?? largest };

  const face = "bold" in shape && shape.bold ? Face.Bold : Face.Plain;
  if (given !== undefined) {
    return { rows: rowsIn(room, text, (row) => measure(row, given, face)), size: given };
  }
  return fitIn(room, text, largest, measure, face);
}

export function fitLabel(
  text: string,
  among: readonly string[],
  width: number,
  measure: Measure,
): FittedWords {
  const room = { width, height: LABEL_HEIGHT };
  const [longest = text] = among.toSorted((one, other) => other.length - one.length);
  const { size } = fitIn(room, longest, LARGEST_LABEL, measure);
  return { rows: rowsIn(room, text, (row) => measure(row, size, Face.Plain)), size };
}

function fitIn(
  room: Room,
  text: string,
  largest: number,
  measure: Measure,
  face = Face.Plain,
): FittedWords {
  for (let size = largest; ; size *= SHRINK) {
    const widthOf = (row: string) => measure(row, size, face);
    const rows = rowsIn(room, text, widthOf);
    const isInside =
      rows.length * size * LINE_HEIGHT <= room.height &&
      rows.every((row) => widthOf(row) <= room.width);
    if (isInside || size * SHRINK < SMALLEST) return { rows, size };
  }
}

function rowsIn({ width }: Room, text: string, widthOf: (row: string) => number): string[] {
  return text.split("\n").flatMap((line) => wrapped(line, width, widthOf));
}

function wrapped(line: string, width: number, widthOf: (row: string) => number): string[] {
  const [first = "", ...words] = line.split(" ");
  const rows = [first];
  for (const word of words) {
    const longer = `${rows.at(-1)} ${word}`;
    if (widthOf(longer) <= width) rows[rows.length - 1] = longer;
    else rows.push(word);
  }
  return rows;
}
