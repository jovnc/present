import { FigureObject } from "../objects/object";
import { ObjectKind } from "../objects/shape";
import { Color, Side } from "../objects/slide";
import type { Span } from "../syntax/tree";
import type { Signature } from "./signature";

export type Numeric = bigint | number;

export type Value =
  | null
  | boolean
  | Numeric
  | string
  | Value[]
  | Tuple
  | Range
  | Dict
  | Series
  | Constant
  | Together
  | Callable
  | WebPage
  | FigureObject;

export class Tuple {
  constructor(readonly items: readonly Value[]) {}
}

export class Range {
  constructor(
    readonly start: bigint,
    readonly stop: bigint,
    readonly step: bigint,
  ) {}

  get length(): bigint {
    const distance = this.step > 0n ? this.stop - this.start : this.start - this.stop;
    const stride = this.step > 0n ? this.step : -this.step;
    return distance > 0n ? (distance + stride - 1n) / stride : 0n;
  }
}

export class Dict {
  readonly entries = new Map<string, { key: Value; value: Value }>();
}

export class Series {
  constructor(
    readonly iterator: () => Iterator<Value>,
    readonly length: (() => number) | null = null,
  ) {}
}

export const WHOLE = "WHOLE";

type ConstantName = Color | Side | typeof WHOLE;

export class Constant {
  constructor(readonly name: ConstantName) {}
}

export class Together {
  constructor(readonly lag: number) {}
}

export class WebPage {
  constructor(
    readonly name: string,
    readonly made: { step: number; call: Span },
  ) {}
}

export type Arguments = { positional: Value[]; named: Map<string, Value>; at: Span };

export class Callable {
  constructor(
    readonly takes: Signature,
    readonly call: (args: Arguments) => Value,
  ) {}
}

export type ValueKind = ReturnType<typeof kindOf>;

export function kindOf(value: Value) {
  if (value === null) return "none";
  if (typeof value === "boolean") return "flag";
  if (typeof value === "string") return "text";
  if (typeof value !== "object") return "number";
  if (Array.isArray(value)) return "list";
  if (value instanceof Tuple) return "tuple";
  if (value instanceof Range) return "range";
  if (value instanceof Dict) return "dict";
  if (value instanceof Series) return "series";
  if (value instanceof Constant) {
    if (value.name === WHOLE) return "area";
    return isSide(value.name) ? "side" : "color";
  }
  if (value instanceof Together) return "together";
  if (value instanceof WebPage) return "webPage";
  return value instanceof Callable ? "function" : value.shape.kind;
}

export function isSide(name: ConstantName): name is Side {
  return Object.values<string>(Side).includes(name);
}

export function isColor(name: ConstantName): name is Color {
  return Object.values<string>(Color).includes(name);
}

export function toNumeric(value: Value): Numeric | null {
  if (typeof value === "boolean") return BigInt(value);
  return typeof value === "bigint" || typeof value === "number" ? value : null;
}

export function like(value: Value, items: readonly Value[]): Value {
  if (typeof value === "string") return items.map(String).join("");
  return value instanceof Tuple ? new Tuple(items) : [...items];
}

export function sequenceOf(value: Value): readonly Value[] | null {
  if (typeof value === "string") return Array.from(value);
  if (value instanceof Tuple) return value.items;
  if (value instanceof FigureObject) return partsOf(value);
  return Array.isArray(value) ? value : null;
}

function partsOf({ shape, parts }: FigureObject): readonly Value[] | null {
  if (parts.length === 0) return null;
  if (shape.kind !== ObjectKind.Table) return parts;
  const { rows, columns } = shape;
  return Array.from({ length: rows }, (_, row) => parts.slice(row * columns, (row + 1) * columns));
}
