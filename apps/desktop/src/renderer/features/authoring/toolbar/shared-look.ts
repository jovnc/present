import {
  type Figure,
  type FigureObject,
  fitWords,
  frameAt,
  ObjectKind,
  type Setting,
  settingOf,
} from "@present/figure";

import { measureText } from "../drawing/measure-text";
import { holdsWords } from "../object-kinds";

const SMALLEST = 1;

export function sharedLook(figure: Figure, step: number, selected: readonly FigureObject[]) {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const shared = <Value>(read: (object: FigureObject) => Value) => {
    const [first, ...others] = selected.map(read);
    return others.every((value) => value === first) ? first : undefined;
  };
  const setting = (name: Setting) => shared((object) => settingOf(frame, object, name));
  const isWhole = selected.every(({ shape }) => !("chart" in shape));
  const hasText = selected.every((object) => holdsWords(object) || isTable(object));
  const size = shared((object) => {
    const { id, shape } = object.parts[0] ?? object;
    const { size: fitted } = fitWords(shape, frame[id]?.look.text ?? "", measureText);
    return Math.round(fitted * 10) / 10;
  });
  return {
    setting,
    bold: isWhole ? setting("bold") : undefined,
    text: hasText ? sizesAround(size) : null,
  };
}

export type TextSizes = { size?: number; smaller?: number; larger?: number };

function sizesAround(size: number | undefined): TextSizes {
  if (size === undefined) return {};
  const larger = Math.floor(size) + 1;
  if (size <= SMALLEST) return { size, larger };
  return { size, larger, smaller: Math.max(SMALLEST, Math.ceil(size) - 1) };
}

function isTable({ shape }: FigureObject): boolean {
  return shape.kind === ObjectKind.Table;
}
