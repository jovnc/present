import type { Drawn } from "../../animation/frame";
import { isMakeable, type MakeableKind, OBJECTS } from "../../language/catalogue";
import type { ParamType, Signature } from "../../language/signature";
import { labelsOf } from "../../objects/boxes";
import type { FigureObject } from "../../objects/object";
import { ObjectKind } from "../../objects/shape";
import { isHex, type Point } from "../../objects/slide";
import { writeNumber, writePoint } from "./edits";

const LINE_REACH = 10;
const CHART_DROP = 12;

export type NewObject = {
  kind: MakeableKind;
  contents?: string | readonly number[] | readonly (readonly (string | number)[])[];
  name?: string;
  start?: Point;
  settings?: Record<string, number | boolean>;
};

export function writeNew({ kind, contents, settings = {} }: NewObject, { x, y }: Point): string {
  if (kind === ObjectKind.Line || kind === ObjectKind.Arrow) {
    const [at, to] = [-LINE_REACH, LINE_REACH].map((by) => writePoint({ x: x + by, y }));
    return `${kind}(at=${at}, to=${to})`;
  }
  const at = writePoint({ x, y: kind === ObjectKind.Bars ? y + CHART_DROP : y });
  const written = [
    ...(contents === undefined ? [] : [writeValue("any", contents)]),
    `at=${at}`,
    ...Object.entries(settings).map(([name, value]) => `${name}=${writeValue("any", value)}`),
  ];
  return `${kind}(${written.join(", ")})`;
}

export function writeCopy({ object, look, line }: Drawn): string | null {
  const { shape } = object;
  if (!isMakeable(shape.kind)) return null;
  const labels = labelsOf(object);
  const known: Record<string, unknown> = {
    values: valuesOf(object),
    ...shape,
    labels: labels.length > 0 ? labels : null,
    ...(shape.kind === ObjectKind.Table && { rows: rowsOf(object, shape.columns) }),
    text: look.text,
    name: look.text,
    color: look.color,
    at: line?.ends[0] ?? look,
    to: line?.ends[1],
  };
  const signature: Signature = OBJECTS[shape.kind];
  const args = Object.entries(signature).flatMap(([name, param], index) => {
    const value = known[name];
    if (value === undefined || value === null || value === param.default) return [];
    const written = writeValue(param.type, value);
    return index === 0 && name !== "at" ? written : `${name}=${written}`;
  });
  return `${shape.kind}(${args.join(", ")})`;
}

export function valuesOf({ shape, parts }: FigureObject): number[] | null {
  if (shape.kind === ObjectKind.Plot) return [...shape.values];
  if (shape.kind !== ObjectKind.Bars && shape.kind !== ObjectKind.Pie) return null;
  return parts
    .toSorted((one, other) => one.id - other.id)
    .flatMap((part) => ("value" in part.shape ? Number(part.shape.value) : []));
}

function rowsOf({ parts }: FigureObject, columns: number): string[][] {
  const texts = parts.map(({ look }) => look.text);
  return Array.from({ length: texts.length / columns }, (_, row) =>
    texts.slice(row * columns, (row + 1) * columns),
  );
}

export function writeValue(type: ParamType, value: unknown): string {
  if (typeof value === "number") return writeNumber(value);
  if (typeof value === "boolean") return value ? "True" : "False";
  if (Array.isArray(value)) return `[${value.map((item) => writeValue(type, item)).join(", ")}]`;
  if (isPoint(value)) return writePoint(value);
  const isName = type === "align" || (type === "color" && !isHex(String(value)));
  return isName ? String(value) : JSON.stringify(value);
}

function isPoint(value: unknown): value is Point {
  return typeof value === "object" && value !== null && "x" in value && "y" in value;
}
