import { type Curve, curveOf } from "./lines";
import type { FigureObject } from "./object";
import { oval } from "./paths";
import { type Lettering, type Look, ObjectKind, type Shape } from "./shape";
import { definitionOf, hasOutline } from "./shapes";
import { type Point, Side, SLIDE_HEIGHT, SLIDE_WIDTH } from "./slide";
import { rotationOf, turned } from "./turning";

export type Measure = (text: string, size: number, lettering: Lettering) => number;

export type Box = { x: number; y: number; width: number; height: number };

export type BoxOf = (object: FigureObject) => Box;

export const LINE_HEIGHT = 1.2;
export const LABEL_HEIGHT = 4;
export const CODE_LINE_HEIGHT = 1.5;
const BAR_SHARE = 2 / 3;
const CORNERS: readonly Point[] = [
  { x: -1, y: -1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: 1 },
];

export const SLIDE_BOX: Box = {
  x: SLIDE_WIDTH / 2,
  y: SLIDE_HEIGHT / 2,
  width: SLIDE_WIDTH,
  height: SLIDE_HEIGHT,
};

export function boxOf(
  object: FigureObject,
  lookOf: (object: FigureObject) => Look,
  known: BoxOf,
  measure: Measure,
): Box {
  const { shape } = object;
  const look = lookOf(object);
  const { x, y } = look;
  if (hasOutline(shape)) return { x, y, width: shape.width, height: shape.height };
  switch (shape.kind) {
    case ObjectKind.Text: {
      const { size, align } = shape;
      const { width, height } = textSize(look.text, size, LINE_HEIGHT, (line) =>
        measure(line, size, shape),
      );
      const shifted = { [Side.Left]: width / 2, [Side.Right]: -width / 2 };
      return { x: x + (align ? shifted[align] : 0), y, width, height };
    }
    case ObjectKind.Code:
      return {
        x,
        y,
        ...textSize(look.text, shape.size, CODE_LINE_HEIGHT, (line) =>
          measure(line, shape.size, shape),
        ),
      };
    case ObjectKind.Icon:
      return { x, y, width: shape.size, height: shape.size };
    case ObjectKind.Circle:
    case ObjectKind.Pie:
      return { x, y, width: shape.radius * 2, height: shape.radius * 2 };
    case ObjectKind.Line:
    case ObjectKind.Arrow:
      return boxAlong(curveOf(shape, look, known));
    case ObjectKind.Bars:
      return aboveLabels(object, { x, y: y - shape.height / 2, ...shape });
    case ObjectKind.Bar: {
      const { chart, pitch, middle, tall } = shape;
      const { x: center, y: base } = lookOf(chart);
      return {
        x: center + x + (look.slot - middle) * pitch,
        y: base + y - tall / 2,
        width: pitch * BAR_SHARE,
        height: tall,
      };
    }
    case ObjectKind.Slice: {
      const { chart, radius, from, to } = shape;
      const center = lookOf(chart);
      const quarters = [0, 0.25, 0.5, 0.75].filter((turn) => from < turn && turn < to);
      const rim = [from, ...quarters, to].map((turn) => onCircle(center, radius, turn));
      return around([center, ...rim]);
    }
    case ObjectKind.Plot:
      return aboveLabels(object, { x, y, ...shape });
    case ObjectKind.Cell: {
      const { chart, offset, width, height } = shape;
      const center = lookOf(chart);
      return { x: center.x + offset.x, y: center.y + offset.y, width, height };
    }
    case ObjectKind.Image:
    case ObjectKind.Table:
      break;
  }
  return { x, y, width: shape.width, height: shape.height };
}

export function boundsOf(shape: Shape, own: Box): Box {
  const rotation = rotationOf(shape);
  if (rotation === 0) return own;
  const [across, down] = [own.width / 2, own.height / 2];
  const definition = definitionOf(shape.kind);
  if (definition && "curve" in definition && definition.curve === oval) {
    const right = turned({ x: own.width, y: 0 }, { x: 0, y: 0 }, rotation);
    const bottom = turned({ x: 0, y: own.height }, { x: 0, y: 0 }, rotation);
    const [width, height] = [Math.hypot(right.x, bottom.x), Math.hypot(right.y, bottom.y)];
    return { x: own.x, y: own.y, width, height };
  }
  const corners = definition && "corners" in definition ? definition.corners : CORNERS;
  const round = shape.kind === ObjectKind.Pill ? Math.min(across, down) : 0;
  const { x, y, width, height } = around(
    corners.map((corner) =>
      turned(
        { x: own.x + corner.x * (across - round), y: own.y + corner.y * (down - round) },
        own,
        rotation,
      ),
    ),
  );
  return { x, y, width: width + round * 2, height: height + round * 2 };
}

export function boxAlong({ ends, middle }: Curve): Box {
  return around([...ends, middle]);
}

export function labelsOf({ shape, parts }: FigureObject): readonly string[] {
  const inOrder = parts.toSorted((one, other) => one.id - other.id);
  const labels = "labels" in shape ? shape.labels : inOrder.map(({ initial }) => initial.text);
  return labels.slice(0, labels.findLastIndex((label) => label !== "") + 1);
}

function aboveLabels(object: FigureObject, { x, y, width, height }: Box): Box {
  const foot = labelsOf(object).length > 0 ? LABEL_HEIGHT : 0;
  return { x, y: y + foot / 2, width, height: height + foot };
}

export function onCircle({ x, y }: Point, radius: number, turn: number): Point {
  const angle = turn * 2 * Math.PI;
  return { x: x + Math.sin(angle) * radius, y: y - Math.cos(angle) * radius };
}

function around(points: Point[]): Box {
  return union(points.map(({ x, y }) => ({ x, y, width: 0, height: 0 })));
}

function textSize(
  text: string,
  size: number,
  lineHeight: number,
  widthOf: (line: string) => number,
) {
  const lines = text.split("\n");
  return { width: Math.max(...lines.map(widthOf)), height: lines.length * size * lineHeight };
}

export function union(boxes: Box[]): Box {
  const left = Math.min(...boxes.map((box) => box.x - box.width / 2));
  const right = Math.max(...boxes.map((box) => box.x + box.width / 2));
  const top = Math.min(...boxes.map((box) => box.y - box.height / 2));
  const bottom = Math.max(...boxes.map((box) => box.y + box.height / 2));
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    width: right - left,
    height: bottom - top,
  };
}

export function anchorOf(drawn: readonly { look: Point; box: Box }[]): Point {
  const [first] = drawn;
  return first && drawn.length === 1 ? first.look : union(drawn.map(({ box }) => box));
}
