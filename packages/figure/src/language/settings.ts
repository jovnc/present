import { fail, FigureErrorCode } from "../errors";
import type { FigureObject } from "../objects/object";
import type { ObjectKind } from "../objects/shape";
import { isMakeable, OBJECTS, TEXT_STYLE_NAMES } from "./catalogue";
import type { Run } from "./run";
import { readArguments, type Signature } from "./signature";
import { Callable, type Value } from "./values";

export const SET = "set";

const NAMES = [
  "width",
  "height",
  "radius",
  "size",
  "solid",
  "dashed",
  ...TEXT_STYLE_NAMES,
  "bend",
  "layer",
] as const;
const DATA = ["values", "rows"];

const PARAMS: Signature = Object.fromEntries(
  Object.values(OBJECTS).flatMap((signature) => Object.entries(settingsIn(signature))),
);

export function settingsOf(kinds: readonly ObjectKind[]): Signature {
  const each = kinds.map((kind) => (isMakeable(kind) ? settingsIn(OBJECTS[kind]) : {}));
  return Object.fromEntries(
    NAMES.flatMap((name) => {
      const param = PARAMS[name];
      return param && each.every((settings) => name in settings) ? [[name, param]] : [];
    }),
  );
}

export function setter(owner: Value, objects: readonly FigureObject[], run: Run): Callable {
  const takes = settingsOf(objects.map(({ shape }) => shape.kind));
  return new Callable(takes, (args) => {
    const read = readArguments(SET, takes, args);
    const names = [...args.named.keys()];
    const given = Object.fromEntries(names.map((name) => [name, read[name]]));
    for (const { shape, parts, made, settings } of objects) {
      if (made.step !== run.timeline.now().step) fail(args.at, { code: FigureErrorCode.SetLater });
      for (const each of [shape, ...parts.map((part) => part.shape)]) Object.assign(each, given);
      settings.push({ call: args.at, lines: [...run.calls, run.statement], names });
    }
    return owner;
  });
}

function settingsIn(signature: Signature): Signature {
  const isChart = DATA.some((name) => name in signature);
  return Object.fromEntries(
    (isChart ? (["layer"] as const) : NAMES).flatMap((name) => {
      const param = signature[name];
      return param ? [[name, { ...param, by: "name" as const }]] : [];
    }),
  );
}
