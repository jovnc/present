import { ObjectKind } from "../../figure/shape";
import { isHex, type Point } from "../../figure/slide";
import type { MakeableKind } from "../../language/catalogue";
import type { ParamType } from "../../language/signature";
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
