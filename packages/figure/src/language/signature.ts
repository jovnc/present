import { fail, FigureErrorCode } from "../errors";
import { type Arguments, Callable, toNumeric, type Value } from "./values";

type ParamTypes = {
  any: Value;
  text: string;
  number: number;
  nonNegative: number;
  whole: bigint;
  flag: boolean;
  function: Callable;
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
  number: toNumber,
  nonNegative: (value) => within(value, (number) => number >= 0),
  whole: (value) => {
    const number = toNumeric(value);
    return typeof number === "bigint" ? number : undefined;
  },
  flag: (value) => (typeof value === "boolean" ? value : undefined),
  function: (value) => (value instanceof Callable ? value : undefined),
};

function toNumber(value: Value): number | undefined {
  if (typeof value !== "bigint" && typeof value !== "number") return undefined;
  const number = Number(value);
  return Math.abs(number) < LARGEST ? number : undefined;
}

function within(value: Value, allows: (number: number) => boolean): number | undefined {
  const number = toNumber(value);
  return number !== undefined && allows(number) ? number : undefined;
}

export function readArguments<S extends Signature>(
  call: string,
  signature: S,
  { positional, named, at }: Arguments,
): ArgumentsOf<S> {
  const namesExcept = (by: Param["by"]) =>
    Object.keys(signature).filter((name) => signature[name]?.by !== by);
  const inOrder = namesExcept("name");
  if (positional.length > inOrder.length) {
    fail(at, { code: FigureErrorCode.ArgumentsTooMany, call, most: inOrder.length });
  }
  const given = new Map(positional.map((value, index) => [inOrder[index], value]));
  const allowed = namesExcept("place");
  for (const [name, value] of named) {
    if (!allowed.includes(name)) {
      fail(at, { code: FigureErrorCode.ArgumentUnknown, call, name, allowed });
    }
    if (given.has(name)) fail(at, { code: FigureErrorCode.ArgumentTwice, call, name });
    given.set(name, value);
  }
  const read = Object.entries(signature).map(([name, param]) => {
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
