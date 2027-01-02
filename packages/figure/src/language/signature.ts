import { fail, FigureErrorCode } from "../errors";
import { isIcon } from "../objects/icons";
import { FigureObject } from "../objects/object";
import type { PropertyTypes } from "../objects/properties";
import type { Align, End } from "../objects/shape";
import { isHex, type Paint, type Point, Side } from "../objects/slide";
import { decimalText } from "./numbers";
import type { CameraTarget } from "./pages";
import {
  type Arguments,
  Callable,
  Constant,
  isColor,
  isSide,
  type Numeric,
  sequenceOf,
  toNumeric,
  type Value,
  WHOLE,
} from "./values";

type ParamTypes = PropertyTypes & {
  any: Value;
  text: string;
  words: string;
  nonNegative: number;
  whole: bigint;
  heights: readonly Numeric[];
  numbers: readonly number[];
  labels: readonly string[];
  rows: readonly (readonly string[])[];
  icon: string;
  image: string;
  point: Point;
  place: End;
  object: FigureObject;
  color: Paint;
  side: Side;
  align: Align;
  function: Callable;
  page: string;
  target: CameraTarget;
};

export type ParamType = keyof ParamTypes;

export type Param = { by?: "place" | "name" } & {
  [Type in ParamType]: { type: Type; required?: true; default?: ParamTypes[Type] };
}[ParamType];

export type Signature = Record<string, Param>;

export const ANY = { type: "any", required: true, by: "place" } as const;
export const ITEMS = { items: ANY } as const satisfies Signature;
export const SORTING = {
  key: { type: "function", by: "name" },
  reverse: { type: "flag", default: false, by: "name" },
} as const satisfies Signature;

export type ArgumentsOf<S extends Signature> = {
  [Name in keyof S]:
    | ParamTypes[S[Name]["type"]]
    | (S[Name] extends { required: true } | { default: unknown } ? never : undefined);
};

const LARGEST = 1e100;

const READERS: { [Type in ParamType]: (value: Value) => ParamTypes[Type] | undefined } = {
  any: (value) => value,
  text: (value) => (typeof value === "string" ? value : undefined),
  words: (value) => (typeof value === "string" ? value : numberText(value)),
  number: toNumber,
  positive: (value) => within(value, (number) => number > 0),
  nonNegative: (value) => within(value, (number) => number >= 0),
  whole: (value) => {
    const number = toNumeric(value);
    return typeof number === "bigint" ? number : undefined;
  },
  heights: (value) => {
    const items = sequenceOf(value);
    return items?.length && items.every(isHeight) ? items : undefined;
  },
  numbers: (value) => {
    const numbers = everyOf(sequenceOf(value), toNumber);
    return numbers && numbers.length > 1 ? numbers : undefined;
  },
  labels: (value) => everyOf(sequenceOf(value), READERS.words),
  rows: (value) => {
    const rows = everyOf(sequenceOf(value), (row) =>
      typeof row === "string" ? undefined : everyOf(sequenceOf(row), READERS.words),
    );
    const columns = rows?.[0]?.length;
    return columns && rows.every(({ length }) => length === columns) ? rows : undefined;
  },
  icon: (value) => (typeof value === "string" && isIcon(value) ? value : undefined),
  image: notEmpty,
  point: (value) => {
    const [x, y, ...others] = (sequenceOf(value) ?? []).map(toNumber);
    return x === undefined || y === undefined || others.length > 0 ? undefined : { x, y };
  },
  place: (value) => (value instanceof FigureObject ? value : READERS.point(value)),
  object: (value) => (value instanceof FigureObject ? value : undefined),
  color: (value) => {
    if (typeof value === "string") return isHex(value) ? value : undefined;
    return value instanceof Constant && isColor(value.name) ? value.name : undefined;
  },
  side: (value) => (value instanceof Constant && isSide(value.name) ? value.name : undefined),
  align: (value) => {
    const side = READERS.side(value);
    return side === Side.Left || side === Side.Right ? side : undefined;
  },
  flag: (value) => (typeof value === "boolean" ? value : undefined),
  function: (value) => (value instanceof Callable ? value : undefined),
  page: notEmpty,
  target: (value) => {
    if (value instanceof Constant) {
      const { name } = value;
      return name === WHOLE || name === Side.Top || name === Side.Bottom ? name : undefined;
    }
    const [x, y, width, height, ...others] = (sequenceOf(value) ?? []).map(toNumber);
    if (x === undefined || y === undefined || others.length > 0) return undefined;
    if (width === undefined || width <= 0) return undefined;
    if (height === undefined) return sequenceOf(value)?.length === 3 ? { x, y, width } : undefined;
    return height > 0 ? { x, y, width, height } : undefined;
  },
};

function everyOf<Item>(
  values: readonly Value[] | null,
  read: (value: Value) => Item | undefined,
): Item[] | undefined {
  const items = values?.map(read);
  return items?.every((item) => item !== undefined) ? items : undefined;
}

function notEmpty(value: Value): string | undefined {
  return typeof value === "string" && value.trim() !== "" ? value : undefined;
}

function toNumber(value: Value): number | undefined {
  if (typeof value !== "bigint" && typeof value !== "number") return undefined;
  const number = Number(value);
  return Math.abs(number) < LARGEST ? number : undefined;
}

function numberText(value: Value): string | undefined {
  if (typeof value === "bigint") return String(value);
  return typeof value === "number" ? decimalText(value) : undefined;
}

function within(value: Value, allows: (number: number) => boolean): number | undefined {
  const number = toNumber(value);
  return number !== undefined && allows(number) ? number : undefined;
}

function isHeight(value: Value): value is Numeric {
  return READERS.nonNegative(value) !== undefined;
}

export function readArguments<S extends Signature>(
  call: string,
  signature: S,
  args: Arguments,
): ArgumentsOf<S>;
export function readArguments(
  call: string,
  signature: Signature,
  { positional, named, at }: Arguments,
): Record<string, unknown> {
  const namesExcept = (by: Param["by"]) =>
    Object.keys(signature).filter((name) => signature[name]?.by !== by);
  const inOrder = namesExcept("name");
  const allowed = namesExcept("place");
  const [first] = allowed;
  if (positional.length > 0 && inOrder.length === 0 && first) {
    fail(at, { code: FigureErrorCode.ArgumentUnnamed, call, name: first });
  }
  if (positional.length > inOrder.length) {
    fail(at, { code: FigureErrorCode.ArgumentsTooMany, call, most: inOrder.length });
  }
  const given = new Map(positional.map((value, index) => [inOrder[index], value]));
  for (const [name, value] of named) {
    if (!allowed.includes(name)) {
      fail(at, { code: FigureErrorCode.ArgumentUnknown, call, name, allowed });
    }
    if (given.has(name)) fail(at, { code: FigureErrorCode.ArgumentTwice, call, name });
    given.set(name, value);
  }
  const read = Object.entries(signature).map(([name, param]): [string, unknown] => {
    const value = given.get(name);
    if (value === undefined) {
      if (param.required) {
        fail(at, { code: FigureErrorCode.ArgumentMissing, call, name, needs: param.type });
      }
      return [name, param.default];
    }
    const argument = READERS[param.type](value);
    if (argument === undefined) {
      fail(at, { code: FigureErrorCode.ArgumentWrong, call, name, needs: param.type });
    }
    return [name, argument];
  });
  return Object.fromEntries(read);
}
