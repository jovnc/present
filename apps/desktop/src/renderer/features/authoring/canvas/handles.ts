import {
  bendToward,
  type Box,
  changeSetting,
  changeValues,
  type Drawn,
  type Figure,
  type FigureObject,
  frameAt,
  GRID,
  type Grip,
  isLine,
  type LineEnd,
  type Moment,
  moveEnd,
  ObjectKind,
  onGrid,
  partsOf,
  onSlide,
  type Point,
  resizeObject,
  rotationDragged,
  rotationOf,
  scaleObjects,
  seenIn,
  type Setting,
  type Setup,
  SLIDE_WIDTH,
  turned,
  union,
  valuesDragged,
  valuesOf,
  wholeOf,
} from "@present/figure";

export enum HandleKind {
  Corner = "corner",
  End = "end",
  Bend = "bend",
  Value = "value",
  Connect = "connect",
  Turn = "turn",
}

export type Handle =
  | { kind: HandleKind.Corner; grip: Grip }
  | { kind: HandleKind.End; end: LineEnd }
  | { kind: HandleKind.Bend }
  | { kind: HandleKind.Value; index: number; edge?: number }
  | { kind: HandleKind.Connect; side: Grip }
  | { kind: HandleKind.Turn; side: Grip };

const SMALLEST = 1;
const LEAST = 0.01;
const SMALLEST_SCALE = 0.1;
const STRAIGHT = 1;
export const CORNERS: readonly Grip[] = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
];
export const SIDES: readonly Grip[] = [
  { x: 0, y: -1 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
];

export function objectIdOf(target: EventTarget): number | null {
  const id = target instanceof Element ? target.getAttribute("data-object") : null;
  return id === null ? null : Number(id);
}

export function isOnSlide(at: Point): boolean {
  const { x, y } = onSlide(at);
  return x === at.x && y === at.y;
}

export type Press = {
  at: Point;
  object: FigureObject | undefined;
  handle: Handle | null;
  isAdding: boolean;
  wasSelected: boolean;
};

export type Pointer = { clientX: number; clientY: number };

export function pointIn(slide: HTMLElement, { clientX, clientY }: Pointer): Point {
  const { left, top, width } = slide.getBoundingClientRect();
  const scale = SLIDE_WIDTH / width;
  return { x: (clientX - left) * scale, y: (clientY - top) * scale };
}

export function menuSpot(event: MouseEvent, at: Point): Point | undefined {
  const isFromKeyboard = event instanceof PointerEvent && event.pointerType === "";
  return isFromKeyboard ? undefined : onGrid(onSlide(at), 1);
}

export function haveSameBox(one: Drawn | undefined, other: Drawn | undefined): boolean {
  return JSON.stringify(one?.box) === JSON.stringify(other?.box);
}

export function handleOf(target: EventTarget): Handle | null {
  const text = target instanceof SVGElement ? target.dataset["handle"] : undefined;
  const handle: unknown = text === undefined ? null : JSON.parse(text);
  return isHandle(handle) ? handle : null;
}

function isHandle(value: unknown): value is Handle {
  return typeof value === "object" && value !== null && "kind" in value;
}

export function gripsOf(object: FigureObject): readonly Grip[] {
  const { shape } = object;
  if ("chart" in shape || "start" in shape) return [];
  const hasSides = "width" in shape && !valuesOf(object) && !isImage(object);
  return hasSides ? [...CORNERS, ...SIDES] : CORNERS;
}

export function keepsShape({ kind }: Handle, picked: readonly FigureObject[]): boolean {
  return kind === HandleKind.Corner && picked.every(isImage);
}

function isImage({ shape }: FigureObject): boolean {
  return shape.kind === ObjectKind.Image;
}

export function cornerOf({ x, y }: Point, box: Box): Point {
  return { x: box.x + (x * box.width) / 2, y: box.y + (y * box.height) / 2 };
}

export function edgeOn(side: Grip, { own, object }: Drawn): { edge: Point; way: Point } {
  const rotation = rotationOf(object.shape);
  return {
    edge: turned(cornerOf(side, own), own, rotation),
    way: turned(side, { x: 0, y: 0 }, rotation),
  };
}

// Handles are drawn for the only one you can see, even when its group has hidden ones.
export function heldIn(frame: readonly Drawn[], selected: readonly FigureObject[]) {
  const seen = seenIn(frame).flatMap(
    ({ object }) => selected.find(({ id }) => id === object.id) ?? [],
  );
  return seen.length === 1 ? seen : selected;
}

type Adjustment = { handle: Handle; from: Point; to: Point; isEven: boolean; grid: Point };

export function adjusted(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  { handle, from, to, isEven, grid }: Adjustment,
): Setup | null {
  const [object, ...others] = picked;
  const frame = frameAt(figure, moment);
  const drawn = object && frame[object.id];
  if (!drawn) return null;
  const { own } = drawn;
  const rotation = rotationOf(object.shape);
  if (handle.kind === HandleKind.Turn) {
    const next = rotationDragged(rotation, own, from, to, isEven);
    return changeSetting(figure, [object], moment, "rotation", next);
  }
  if (handle.kind === HandleKind.Corner) {
    const held = { x: -handle.grip.x, y: -handle.grip.y };
    if (others.length === 0) {
      const reach = reachFrom(cornerOf(held, own), handle.grip, turned(to, own, -rotation));
      return resizeObject(
        figure,
        object,
        moment,
        sizesFor(drawn, handle.grip, reach, isEven, grid),
        held,
      );
    }
    const box = union(picked.flatMap(({ id }) => frame[id]?.box ?? []));
    const reach = reachFrom(cornerOf(held, box), handle.grip, to);
    const by = Math.max(SMALLEST_SCALE, reach.x / box.width || 0, reach.y / box.height || 0);
    const next = scaleObjects(figure, picked, moment, cornerOf(held, box), by);
    return next && { figure: next, others: 0 };
  }
  if (handle.kind === HandleKind.End) {
    const next = moveEnd(figure, object, moment, handle.end, onGrid(to));
    return next && { figure: next, others: 0 };
  }
  if (handle.kind === HandleKind.Value) {
    const chart = frame[wholeOf(object).id];
    if (!chart) return null;
    const values = valuesDragged(chart, handle.index, to, handle.edge);
    if (chart.object.shape.kind !== ObjectKind.Bars) {
      return changeValues(figure, chart.object, moment, values);
    }
    const bar = partsOf(chart.object)[handle.index];
    return bar ? changeSetting(figure, [bar], moment, "value", values[handle.index] ?? 0) : null;
  }
  if (handle.kind !== HandleKind.Bend || !isLine(object.shape)) return null;
  const boxOf = ({ id }: FigureObject) => frame[id]?.own ?? own;
  const bend = bendToward(object.shape, drawn.look, boxOf, to);
  const next = Math.abs(bend) < STRAIGHT ? 0 : Math.round(bend / GRID) * GRID;
  return changeSetting(figure, [object], moment, "bend", next);
}

function reachFrom(held: Point, grip: Grip, to: Point): Point {
  return { x: (to.x - held.x) * grip.x, y: (to.y - held.y) * grip.y };
}

function sizesFor(
  { object: { shape }, own: box }: Drawn,
  grip: Grip,
  { x: across, y: down }: Point,
  isEven: boolean,
  grid: Point,
): Map<Setting, number> {
  const sizes = new Map<Setting, number>();
  const by = Math.max(across / box.width, down / box.height);
  if ("chart" in shape || "start" in shape) return sizes;
  if ("width" in shape) {
    const labels = box.height - shape.height;
    if (isEven && grip.x !== 0 && grip.y !== 0) {
      const isWide = box.width >= box.height;
      const scale = isWide
        ? rounded(box.width * by, grid.x) / box.width
        : rounded(box.height * by, grid.y) / box.height;
      const exactly = (length: number) => Math.max(LEAST, Math.round(length * 100) / 100);
      return sizes
        .set("width", exactly(box.width * scale))
        .set("height", exactly(box.height * scale - labels));
    }
    if (grip.x !== 0) sizes.set("width", rounded(across, grid.x));
    if (grip.y !== 0) sizes.set("height", rounded(down - labels, grid.y));
    return sizes;
  }
  if (shape.kind === ObjectKind.Circle || shape.kind === ObjectKind.Pie) {
    return sizes.set(
      "radius",
      rounded(Math.max(across, down) / 2, across > down ? grid.x : grid.y),
    );
  }
  return sizes.set("size", rounded(shape.size * by, GRID));
}

function rounded(size: number, grid: number): number {
  return Math.max(SMALLEST, Math.round(size / grid) * grid);
}
