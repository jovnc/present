import { fail, FigureErrorCode } from "../errors";
import { RESTING } from "../objects/effects";
import { Adjust, FigureObject } from "../objects/object";
import { type Look, ObjectKind, type Shape } from "../objects/shape";
import { isOutlined } from "../objects/shapes";
import { CENTER, Color, type Point } from "../objects/slide";
import { type MakeableKind, OBJECTS } from "./catalogue";
import { canMove, recordPlacement } from "./moving";
import type { Run } from "./run";
import { readArguments } from "./signature";
import type { Arguments } from "./values";

const MOST_OBJECTS = 1000;
const WIDEST_PITCH = 12;
const WIDEST_CHART = 84;
const WIDEST_CELL = 16;
const ROW_HEIGHT = 6;
const ROW_SHARE = 2;
const SLICE_COLORS = [
  Color.Blue,
  Color.Teal,
  Color.Yellow,
  Color.Orange,
  Color.Pink,
  Color.Purple,
  Color.Green,
  Color.Red,
];

export function makeObject(kind: MakeableKind, args: Arguments, run: Run): FigureObject {
  const add = (shape: Shape, look: Partial<Look>, at: Point | undefined, otherwise = CENTER) => {
    const object = addObject(shape, { ...(at ?? otherwise), ...look }, args, run);
    if (canMove(object))
      recordPlacement(object, args.at, at ? Adjust.Shift : Adjust.At, at ?? null, [], run);
    return object;
  };
  const addPart = (shape: Shape & { chart: FigureObject }, look: Partial<Look>) =>
    shape.chart.parts.push(addObject(shape, look, args, run));

  if (isOutlined(kind)) {
    const { text, at, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
    return add({ kind, ...shape }, { text, color }, at);
  }
  switch (kind) {
    case ObjectKind.Text: {
      const { text, at, color, align, ...shape } = readArguments(kind, OBJECTS[kind], args);
      return add({ kind, align: align ?? null, ...shape }, { text, color }, at);
    }
    case ObjectKind.Code: {
      const { text, at, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
      return add({ kind, ...shape }, { text: withoutMargin(text), color }, at);
    }
    case ObjectKind.Icon: {
      const { name, at, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
      return add({ kind, ...shape }, { text: name, color }, at);
    }
    case ObjectKind.Image: {
      const { name, at, ...shape } = readArguments(kind, OBJECTS[kind], args);
      return add({ kind, ...shape }, { text: name }, at);
    }
    case ObjectKind.Circle: {
      const { text, at, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
      return add({ kind, ...shape }, { text, color }, at);
    }
    case ObjectKind.Line:
    case ObjectKind.Arrow: {
      const { at, to, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
      const place = at instanceof FigureObject ? CENTER : at;
      return add({ kind, start: at, end: to, ...shape }, { color }, place);
    }
    case ObjectKind.Bars: {
      const read = readArguments(kind, OBJECTS[kind], args);
      const { values, at, height, color, labels, layer, ...given } = read;
      const { width = Math.min(values.length * WIDEST_PITCH, WIDEST_CHART) } = given;
      const tallest = Math.max(...values.map(Number)) || 1;
      const base = { x: CENTER.x, y: CENTER.y + height / 2 };
      const chart = add({ kind, width, height, layer }, { color }, at, base);
      const middle = (values.length - 1) / 2;
      const pitch = width / values.length;
      for (const [slot, value] of values.entries()) {
        const tall = (Number(value) / tallest) * height;
        const bar = { value, chart, pitch, middle, tall, layer };
        addPart({ kind: ObjectKind.Bar, ...bar }, { slot, color, text: labels[slot] ?? "" });
      }
      return chart;
    }
    case ObjectKind.Pie: {
      const { values, at, radius, labels, layer } = readArguments(kind, OBJECTS[kind], args);
      const chart = add({ kind, radius, layer }, {}, at);
      const total = values.reduce((sum: number, value) => sum + Number(value), 0) || 1;
      let from = 0;
      for (const [index, value] of values.entries()) {
        const to = from + Number(value) / total;
        const look = {
          color: SLICE_COLORS[index % SLICE_COLORS.length],
          text: labels[index] ?? "",
        };
        addPart({ kind: ObjectKind.Slice, value, chart, radius, from, to, layer }, look);
        from = to;
      }
      return chart;
    }
    case ObjectKind.Table: {
      const read = readArguments(kind, OBJECTS[kind], args);
      const { rows, at, size, color, header, layer, ...given } = read;
      const columns = rows[0]?.length ?? 1;
      const { width = Math.min(columns * WIDEST_CELL, WIDEST_CHART) } = given;
      const { height = rows.length * (size ? size * ROW_SHARE : ROW_HEIGHT) } = given;
      const shape = { width, height, size, rows: rows.length, columns, layer };
      const chart = add({ kind, ...shape }, { color }, at);
      const cell = { width: width / columns, height: height / rows.length, size, layer };
      for (const [row, texts] of rows.entries()) {
        for (const [column, text] of texts.entries()) {
          const offset = {
            x: (column - (columns - 1) / 2) * cell.width,
            y: (row - (rows.length - 1) / 2) * cell.height,
          };
          const bold = header && row === 0;
          addPart({ kind: ObjectKind.Cell, chart, offset, bold, ...cell }, { text, color });
        }
      }
      return chart;
    }
    case ObjectKind.Plot:
      break;
  }
  const { at, color, ...shape } = readArguments(kind, OBJECTS[kind], args);
  return add({ kind, ...shape }, { color }, at);
}

function addObject(shape: Shape, look: Partial<Look>, { at }: Arguments, run: Run): FigureObject {
  if (run.objects.length >= MOST_OBJECTS) {
    fail(at, { code: FigureErrorCode.TooManyObjects, most: MOST_OBJECTS });
  }
  run.spend(at, look.text?.length);
  const object = new FigureObject(
    run.objects.length,
    shape,
    {
      ...RESTING,
      color: Color.Ink,
      text: "",
      lines: null,
      hidden: false,
      ...look,
    },
    {
      ...run.timeline.now(),
      call: { from: at.from, to: at.to },
      lines: [...run.calls, run.statement],
    },
  );
  run.objects.push(object);
  return object;
}

export function withoutMargin(code: string): string {
  const lines = code.replace(/^\n/, "").trimEnd().split("\n");
  const margins = lines.filter((line) => line.trim()).map((line) => line.search(/\S/));
  const margin = Math.min(...margins);
  return lines.map((line) => line.slice(margin)).join("\n");
}
