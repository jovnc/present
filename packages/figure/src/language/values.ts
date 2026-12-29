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
  | Callable;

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
  return "function";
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
  return Array.isArray(value) ? value : null;
}
