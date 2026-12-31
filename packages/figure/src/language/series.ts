import { fail, FigureErrorCode } from "../errors";
import type { Span } from "../syntax/tree";
import { bulkCost, type Run } from "./run";
import { Dict, kindOf, Range, sequenceOf, Series, type Value } from "./values";

const RUNNING = new WeakSet<Iterator<Value>>();

export function iterate(value: Value, run: Run, at: Span): Generator<Value> {
  if (typeof value === "string") run.spend(at, bulkCost(value.length));
  return charged(iteratorOf(value, at), run, at);
}

export function extend(list: Value[], by: Value, run: Run, at: Span) {
  for (const item of iterate(by === list ? [...list] : by, run, at)) list.push(item);
}

function* charged(iterator: Iterator<Value>, run: Run, at: Span): Generator<Value> {
  for (let next = nextOf(iterator, at); !next.done; next = nextOf(iterator, at)) {
    run.spend(at);
    yield next.value;
  }
}

function nextOf(iterator: Iterator<Value>, at: Span): IteratorResult<Value> {
  if (RUNNING.has(iterator)) fail(at, { code: FigureErrorCode.CallsTooDeep });
  RUNNING.add(iterator);
  const next = iterator.next();
  RUNNING.delete(iterator);
  return next;
}

function iteratorOf(value: Value, at: Span): Iterator<Value> {
  if (value instanceof Series) return value.iterator();
  if (value instanceof Range) return countUp(value);
  if (value instanceof Dict) return entriesOf(value, at).map(({ key }) => key);
  const items = sequenceOf(value);
  return items?.values() ?? fail(at, { code: FigureErrorCode.NotIterable, kind: kindOf(value) });
}

function* countUp({ start, step, length }: Range): Generator<bigint> {
  for (let index = 0n; index < length; index += 1n) yield start + index * step;
}

export function* entriesOf(dict: Dict, at: Span) {
  const { size } = dict.entries;
  for (const entry of dict.entries.values()) {
    yield entry;
    if (dict.entries.size !== size) fail(at, { code: FigureErrorCode.ChangedWhileLooping });
  }
}

export function lengthOf(value: Value, run: Run, at: Span): bigint {
  if (typeof value === "string") run.spend(at, bulkCost(value.length));
  if (value instanceof Range) return value.length;
  if (value instanceof Dict) return BigInt(value.entries.size);
  const count = value instanceof Series ? value.length?.() : sequenceOf(value)?.length;
  if (count === undefined) fail(at, { code: FigureErrorCode.NotIterable, kind: kindOf(value) });
  return BigInt(count);
}

export function wholeIndex(index: Value, at: Span): bigint {
  if (typeof index === "boolean") return BigInt(index);
  return typeof index === "bigint" ? index : fail(at, { code: FigureErrorCode.IndexNotWhole });
}

export function positionIn(count: bigint, index: Value, at: Span): bigint {
  const whole = wholeIndex(index, at);
  const position = whole < 0n ? whole + count : whole;
  if (position >= 0n && position < count) return position;
  return fail(at, {
    code: FigureErrorCode.IndexOutside,
    index: Number(whole),
    count: Number(count),
  });
}
