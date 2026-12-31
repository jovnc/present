import { fail, FigureErrorCode } from "../errors";
import { FigureObject } from "../objects/object";
import type { ComparisonOperator, Span } from "../syntax/tree";
import { bulkCost, type Run } from "./run";
import { iterate } from "./series";
import {
  type Callable,
  Constant,
  Dict,
  kindOf,
  Range,
  sequenceOf,
  Series,
  toNumeric,
  Tuple,
  type Value,
} from "./values";

export function truthy(value: Value): boolean {
  if (typeof value === "string" || Array.isArray(value)) return value.length > 0;
  if (value instanceof Tuple) return value.items.length > 0;
  if (value instanceof Dict) return value.entries.size > 0;
  if (value instanceof Range) return value.length > 0n;
  if (value instanceof Series) return value.length === null || value.length() > 0;
  return Boolean(value);
}

type Compared = [left: Value, right: Value, run: Run, at: Span];

export const HOLDS: Record<ComparisonOperator, (...compared: Compared) => boolean> = {
  "==": equals,
  "!=": (...compared) => !equals(...compared),
  in: isIn,
  "not in": (...compared) => !isIn(...compared),
  is: isSame,
  "is not": (...compared) => !isSame(...compared),
  "<": (...compared) => order(...compared) < 0,
  "<=": (...compared) => order(...compared) <= 0,
  ">": (...compared) => order(...compared) > 0,
  ">=": (...compared) => order(...compared) >= 0,
};

export function equals(left: Value, right: Value, run: Run, at: Span): boolean {
  run.spend(at);
  const [a, b] = [toNumeric(left), toNumeric(right)];
  if (a !== null && b !== null) return a == b;
  if (left instanceof Dict && right instanceof Dict) {
    if (left.entries.size !== right.entries.size) return false;
    run.spend(at, bulkCost(left.entries.size));
    return [...left.entries].every(([key, { value }]) => {
      const other = right.entries.get(key);
      return other !== undefined && equals(value, other.value, run, at);
    });
  }
  if (left instanceof Range && right instanceof Range) {
    const { length } = left;
    if (length !== right.length) return false;
    return (
      length === 0n || (left.start === right.start && (length === 1n || left.step === right.step))
    );
  }
  const alike =
    (Array.isArray(left) && Array.isArray(right)) ||
    (left instanceof Tuple && right instanceof Tuple);
  if (!alike) return left === right;
  const [ours, theirs] = [sequenceOf(left) ?? [], sequenceOf(right) ?? []];
  return (
    ours.length === theirs.length &&
    ours.every((item, i) => equals(item, theirs[i] ?? null, run, at))
  );
}

export function order(left: Value, right: Value, run: Run, at: Span): number {
  run.spend(at);
  const [a, b] = [toNumeric(left), toNumeric(right)];
  if (a !== null && b !== null) return a < b ? -1 : Number(a > b);
  if (typeof left === "string" && typeof right === "string") {
    return left < right ? -1 : Number(left > right);
  }
  const alike =
    (Array.isArray(left) && Array.isArray(right)) ||
    (left instanceof Tuple && right instanceof Tuple);
  if (!alike) return cannotCompare(left, right, at);
  const [ours, theirs] = [sequenceOf(left) ?? [], sequenceOf(right) ?? []];
  for (const [index, item] of ours.entries()) {
    const other = theirs[index];
    if (other === undefined) return 1;
    if (!equals(item, other, run, at)) return order(item, other, run, at);
  }
  return ours.length < theirs.length ? -1 : 0;
}

export function sortedBy(
  items: Value[],
  key: Callable | undefined,
  reverse: boolean,
  run: Run,
  at: Span,
): Value[] {
  const direction = reverse ? -1 : 1;
  return keyed(items, key, at)
    .toSorted((one, other) => direction * order(one.by, other.by, run, at))
    .map(({ item }) => item);
}

export function bestOf(
  items: Value[],
  key: Callable | undefined,
  isBetter: (difference: number) => boolean,
  run: Run,
  at: Span,
): Value {
  const [first, ...others] = keyed(items, key, at);
  if (!first) return fail(at, { code: FigureErrorCode.NothingToPick });
  return others.reduce(
    (best, each) => (isBetter(order(each.by, best.by, run, at)) ? each : best),
    first,
  ).item;
}

function keyed(items: Value[], key: Callable | undefined, at: Span) {
  return items.map((item) => ({
    item,
    by: key ? key.call({ positional: [item], named: new Map(), at }) : item,
  }));
}

function isIn(item: Value, container: Value, run: Run, at: Span): boolean {
  if (typeof container === "string") {
    run.spend(at, bulkCost(container.length));
    if (typeof item === "string") return container.includes(item);
    return cannotCompare(item, container, at);
  }
  if (container instanceof Dict) return container.entries.has(keyOf(item, run, at));
  for (const each of iterate(container, run, at)) if (equals(each, item, run, at)) return true;
  return false;
}

function cannotCompare(left: Value, right: Value, at: Span): never {
  return fail(at, {
    code: FigureErrorCode.CannotCompare,
    left: kindOf(left),
    right: kindOf(right),
  });
}

function isSame(left: Value, right: Value, _run: Run, at: Span): boolean {
  const compared = [left, right].some(
    (value) => value === null || typeof value === "boolean" || typeof value === "object",
  );
  if (compared) return left === right;
  return fail(at, { code: FigureErrorCode.NotSupported, construct: "is" });
}

export function keyOf(value: Value, run: Run, at: Span): string {
  return JSON.stringify(keyParts(value, run, at));
}

function keyParts(value: Value, run: Run, at: Span): unknown {
  run.spend(at, typeof value === "string" ? bulkCost(value.length) : 1);
  const number = toNumeric(value);
  if (number !== null) return ["n", String(Number.isInteger(number) ? BigInt(number) : number)];
  if (value === null || typeof value === "string") return value;
  if (value instanceof Tuple) return ["t", ...value.items.map((item) => keyParts(item, run, at))];
  if (value instanceof FigureObject) return ["o", value.id];
  if (value instanceof Constant) return ["c", value.name];
  return fail(at, { code: FigureErrorCode.KeyNotAllowed, kind: kindOf(value) });
}
