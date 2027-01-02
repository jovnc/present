import {
  type Figure,
  type FigureObject,
  type FlagName,
  frameAt,
  type NumberName,
  settingOf,
  settingsOf,
  styleOf,
  takesColor,
} from "@present/figure";

import { toFontSize } from "./font-size";

const SMALLEST = 1;

export type SharedLook = ReturnType<typeof sharedLook>;

export function sharedLook(figure: Figure, step: number, selected: readonly FigureObject[]) {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const settings = settingsOf(selected.map(({ shape }) => shape.kind));
  const painted = selected.flatMap(({ id, parts }) =>
    parts.length > 0 ? parts.map((part) => part.id) : id,
  );
  const [color, ...otherColors] = new Set(painted.map((id) => frame[id]?.look.color));
  const sizes = selected.map((object) => styleOf(frame, object, figure.measure).size);
  const [size, ...otherSizes] = new Set(sizes);
  const valuesOf = (name: FlagName | NumberName) =>
    new Set(selected.map((object) => settingOf(frame, object, name)));
  return {
    hasColor: selected.every(takesColor),
    color: otherColors.length === 0 ? color : undefined,
    has: (name: FlagName | NumberName) => name in settings,
    isOn: (name: FlagName) => [...valuesOf(name)].every((value) => value === true),
    numberOf: (name: NumberName): number | undefined => {
      const [value, ...others] = valuesOf(name);
      return typeof value === "number" && others.length === 0 ? value : undefined;
    },
    sizes: sizes.includes(undefined)
      ? null
      : sizesAround(otherSizes.length === 0 ? size : undefined),
  };
}

type TextSizes = { size?: number; smaller?: number; larger?: number };

function sizesAround(units: number | undefined): TextSizes {
  if (units === undefined) return {};
  const size = toFontSize(units);
  const larger = size + 1;
  return size > SMALLEST ? { size, larger, smaller: size - 1 } : { size, larger };
}
