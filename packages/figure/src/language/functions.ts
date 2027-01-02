import { fail, FigureErrorCode } from "../errors";
import { Color, Side } from "../objects/slide";
import type { Span } from "../syntax/tree";
import { MAKEABLE, OBJECTS } from "./catalogue";
import { combine } from "./combine";
import { bestOf, sortedBy, truthy } from "./compare";
import { textFor } from "./display";
import { makeObject } from "./make";
import { objectsIn } from "./members";
import { toPlaces } from "./numbers";
import { makePage, WEB_PAGE } from "./pages";
import type { Run } from "./run";
import { iterate, lengthOf } from "./series";
import { ANY, type ArgumentsOf, ITEMS, readArguments, type Signature, SORTING } from "./signature";
import {
  type Arguments,
  Callable,
  Constant,
  Dict,
  kindOf,
  Range,
  sequenceOf,
  Series,
  Together,
  toNumeric,
  Tuple,
  type Value,
  WHOLE,
} from "./values";

export const GROUP = "Group";
const STEP_COST = 100;
const MOST_DIGITS = 300;
const MEMBERS = {
  objects: { type: "object", required: true, by: "place" },
} as const satisfies Signature;
const SOME_ITEMS = { items: { type: "any", by: "place" } } as const satisfies Signature;
const NUMBER = {
  value: { type: "number", required: true, by: "place" },
} as const satisfies Signature;

export function builtins(run: Run): Map<string, Value> {
  const names = new Map<string, Value>();
  const define = <S extends Signature>(
    name: string,
    signature: S,
    body: (args: ArgumentsOf<S>, at: Span) => Value,
  ) => {
    const call = (args: Arguments) => body(readArguments(name, signature, args), args.at);
    names.set(name, new Callable(signature, call));
  };

  for (const name of [...Object.values(Color), ...Object.values(Side), WHOLE] as const) {
    names.set(name, new Constant(name));
  }
  for (const kind of MAKEABLE) {
    names.set(kind, new Callable(OBJECTS[kind], (args) => makeObject(kind, args, run)));
  }

  names.set(
    GROUP,
    new Callable(MEMBERS, (args) => {
      const members = positionalOnly(GROUP, args);
      const objects = members.map((member) => objectsIn(member, () => run.spend(args.at)));
      if (members.length === 0 || objects.includes(null)) {
        const wrong = { call: GROUP, name: "objects", needs: "object" } as const;
        fail(args.at, { code: FigureErrorCode.ArgumentWrong, ...wrong });
      }
      if (objects.flat().length > 0) {
        run.groups.push({ members, call: { from: args.at.from, to: args.at.to } });
      }
      return members;
    }),
  );

  define(WEB_PAGE, { page: { type: "page", required: true } }, ({ page }, at) =>
    makePage(page, at, run),
  );

  names.set("pi", Math.PI);
  names.set("together", new Together(0));
  define("wait", { seconds: { type: "nonNegative", default: 1 } }, ({ seconds }, at) => {
    if (run.timeline.isTogether()) {
      fail(at, { code: FigureErrorCode.NotInsideTogether, call: "wait" });
    }
    run.timeline.wait(seconds, at);
    return null;
  });
  define("step", {}, (_args, at) => {
    if (run.timeline.isTogether()) {
      fail(at, { code: FigureErrorCode.NotInsideTogether, call: "step" });
    }
    run.spend(at, STEP_COST);
    run.timeline.startStep([...run.calls, run.statement]);
    return null;
  });

  define("len", ITEMS, ({ items }, at) => lengthOf(items, run, at));
  define("list", SOME_ITEMS, ({ items = [] }, at) => [...iterate(items, run, at)]);
  define("tuple", SOME_ITEMS, ({ items = [] }, at) => new Tuple([...iterate(items, run, at)]));
  define(
    "range",
    {
      start: { type: "whole", required: true, by: "place" },
      stop: { type: "whole", by: "place" },
      step: { type: "whole", default: 1n, by: "place" },
    },
    ({ start, stop, step }, at) => {
      if (step === 0n) fail(at, { code: FigureErrorCode.CountByZero });
      return stop === undefined ? new Range(0n, start, step) : new Range(start, stop, step);
    },
  );
  define("enumerate", { ...ITEMS, start: { type: "whole", default: 0n } }, ({ items, start }, at) =>
    once(numbered(iterate(items, run, at), start)),
  );
  names.set(
    "zip",
    new Callable(ITEMS, (args) => {
      const lists = positionalOnly("zip", args);
      return once(zipped(lists.map((list) => iterate(list, run, args.at))));
    }),
  );
  define("reversed", ITEMS, ({ items }, at) => {
    const inOrder = items instanceof Range || items instanceof Dict || sequenceOf(items);
    if (!inOrder) fail(at, { code: FigureErrorCode.NotIndexable, kind: kindOf(items) });
    return once([...iterate(items, run, at)].toReversed().values());
  });
  define("sorted", { ...ITEMS, ...SORTING }, ({ items, key, reverse }, at) =>
    sortedBy([...iterate(items, run, at)], key, reverse, run, at),
  );

  for (const [name, isBetter] of [
    ["min", (difference: number) => difference < 0],
    ["max", (difference: number) => difference > 0],
  ] as const) {
    names.set(name, new Callable(ITEMS, (args) => pick(name, args, isBetter, run)));
  }
  define("sum", { ...ITEMS, start: { type: "any", default: 0n } }, ({ items, start }, at) =>
    total([...iterate(items, run, at)], start, run, at),
  );
  define("any", ITEMS, ({ items }, at) => {
    for (const item of iterate(items, run, at)) if (truthy(item)) return true;
    return false;
  });
  define("all", ITEMS, ({ items }, at) => {
    for (const item of iterate(items, run, at)) if (!truthy(item)) return false;
    return true;
  });

  define("str", { value: { type: "any", default: "" } }, ({ value }, at) => {
    const text = textFor(value, run, at);
    run.spend(at, text.length);
    return text;
  });
  define("int", { value: { type: "any", default: 0n, by: "place" } }, ({ value }, at) =>
    toWhole(value, run, at),
  );
  define("float", { value: { type: "any", default: 0, by: "place" } }, ({ value }, at) =>
    toDecimal(value, run, at),
  );
  define("abs", { value: ANY }, ({ value }, at) => {
    const number = toNumeric(value) ?? notANumber(value, run, at);
    return typeof number === "number" ? Math.abs(number) : number < 0n ? -number : number;
  });
  define("round", { value: ANY, ndigits: { type: "whole" } }, ({ value, ndigits }, at) => {
    const number = toNumeric(value) ?? notANumber(value, run, at);
    if (ndigits !== undefined && ndigits < 0n) {
      fail(at, { code: FigureErrorCode.NotSupported, construct: "round(…, -1)" });
    }
    if (typeof number === "bigint") return number;
    const rounded = toPlaces(number, Number(ndigits ?? 0n), at);
    return ndigits === undefined ? BigInt(rounded) : Number(rounded);
  });
  define("sqrt", { value: { type: "nonNegative", required: true, by: "place" } }, ({ value }) =>
    Math.sqrt(value),
  );
  define("sin", NUMBER, ({ value }) => Math.sin(value));
  define("cos", NUMBER, ({ value }) => Math.cos(value));
  return names;
}

function once(iterator: Iterator<Value>): Series {
  return new Series(() => iterator);
}

function positionalOnly(call: string, { positional, named, at }: Arguments): Value[] {
  const [name] = named.keys();
  if (name !== undefined) {
    fail(at, { code: FigureErrorCode.ArgumentUnknown, call, name, allowed: [] });
  }
  return positional;
}

function* numbered(items: Iterable<Value>, start: bigint): Generator<Value> {
  let index = start;
  for (const item of items) {
    yield new Tuple([index, item]);
    index += 1n;
  }
}

function* zipped(iterators: Iterator<Value>[]): Generator<Value> {
  while (iterators.length > 0) {
    const row: Value[] = [];
    for (const iterator of iterators) {
      const next = iterator.next();
      if (next.done) return;
      row.push(next.value);
    }
    yield new Tuple(row);
  }
}

function pick(
  call: string,
  { positional, named, at }: Arguments,
  isBetter: (difference: number) => boolean,
  run: Run,
): Value {
  const { key } = readArguments(call, { key: { type: "function" } } as const, {
    positional: [],
    named,
    at,
  });
  const [first, ...others] = positional;
  if (first === undefined) {
    return fail(at, { code: FigureErrorCode.ArgumentMissing, call, name: "items", needs: "any" });
  }
  const items = others.length > 0 ? positional : [...iterate(first, run, at)];
  return bestOf(items, key, isBetter, run, at);
}

function total(items: Value[], start: Value, run: Run, at: Span): Value {
  if (typeof start === "string") {
    fail(at, { code: FigureErrorCode.ArgumentWrong, call: "sum", name: "start", needs: "number" });
  }
  let sum: Value = start;
  let lost = 0;
  for (const item of items) {
    const number = toNumeric(item);
    if (typeof sum !== "number" || number === null) {
      sum = combine("+", typeof sum === "number" ? sum + lost : sum, item, run, at);
      lost = 0;
      continue;
    }
    const added = Number(number);
    const next = sum + added;
    lost += Math.abs(sum) >= Math.abs(added) ? sum - next + added : added - next + sum;
    sum = next;
  }
  if (typeof sum !== "number") return sum;
  const whole = sum + lost;
  return Number.isFinite(whole) ? whole : fail(at, { code: FigureErrorCode.NumberTooLarge });
}

function toWhole(value: Value, run: Run, at: Span): bigint {
  if (typeof value === "string" && /^\s*[+-]?\d+(_\d+)*\s*$/.test(value)) {
    if (value.length > MOST_DIGITS) fail(at, { code: FigureErrorCode.NumberTooLarge });
    return BigInt(value.replaceAll("_", ""));
  }
  const number = toNumeric(value) ?? notANumber(value, run, at);
  return BigInt(typeof number === "bigint" ? number : Math.trunc(number));
}

function toDecimal(value: Value, run: Run, at: Span): number {
  if (typeof value === "string" && /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*$/i.test(value)) {
    const number = Number(value);
    return Number.isFinite(number) ? number : fail(at, { code: FigureErrorCode.NumberTooLarge });
  }
  return Number(toNumeric(value) ?? notANumber(value, run, at));
}

function notANumber(value: Value, run: Run, at: Span): never {
  return fail(at, { code: FigureErrorCode.NotANumber, text: textFor(value, run, at) });
}
