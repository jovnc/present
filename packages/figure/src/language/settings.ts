import { fail, FigureErrorCode } from "../errors";
import type { FigureObject } from "../objects/object";
import { PROPERTIES, PROPERTY_NAMES, type PropertyName } from "../objects/properties";
import type { ObjectKind } from "../objects/shape";
import { isMakeable, OBJECTS } from "./catalogue";
import type { Run } from "./run";
import { readArguments, type Signature } from "./signature";
import { Callable, type Value } from "./values";

export const SET = "set";

const DATA = ["values", "rows"];

export function settingsOf(kinds: readonly ObjectKind[]): Signature {
  const shared = PROPERTY_NAMES.filter((name) => kinds.every((kind) => canSet(kind, name)));
  return Object.fromEntries(shared.map((name) => [name, { ...PROPERTIES[name], by: "name" }]));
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

function canSet(kind: ObjectKind, name: PropertyName): boolean {
  if (!isMakeable(kind)) return false;
  const signature = OBJECTS[kind];
  const isChart = DATA.some((data) => data in signature);
  return name in signature && (!isChart || name === "layer");
}
