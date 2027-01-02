import { ObjectKind, type PartKind, type TextStyle } from "../objects/shape";
import { type OutlinedKind, SHAPES } from "../objects/shapes";
import { Color, Side } from "../objects/slide";
import type { Param, Signature } from "./signature";

export type MakeableKind = Exclude<ObjectKind, PartKind>;

const COLOR = { type: "color", default: Color.Ink } as const;
const FLAG = { type: "flag", default: false } as const;
const SIZE = { type: "positive", default: 4 } as const;
const AUTO_SIZE = { type: "positive" } as const;
const LAYER = { type: "number", default: 0, by: "name" } as const;
const LABELS = { type: "labels", default: [], by: "name" } as const;
const TEXT_STYLE = { bold: FLAG, italic: FLAG, underline: FLAG } as const satisfies Record<
  keyof TextStyle,
  Param
>;
export const TEXT_STYLE_NAMES = Object.keys(TEXT_STYLE);
const LABELED = {
  text: { type: "words", default: "" },
  at: { type: "point" },
} as const satisfies Signature;
const LINE = {
  at: { type: "place", required: true },
  to: { type: "place", required: true },
  color: COLOR,
  bend: { type: "number", default: 0 },
  dashed: FLAG,
  layer: LAYER,
} as const satisfies Signature;

function outlined(width: number, height: number) {
  return {
    ...LABELED,
    width: { type: "positive", default: width },
    height: { type: "positive", default: height },
    size: AUTO_SIZE,
    color: COLOR,
    solid: FLAG,
    layer: LAYER,
  } as const satisfies Signature;
}

function outlinedObjects(): Record<OutlinedKind, ReturnType<typeof outlined>>;
function outlinedObjects(): Record<string, Signature> {
  return Object.fromEntries(
    Object.entries(SHAPES).map(([kind, { width, height }]) => [kind, outlined(width, height)]),
  );
}

export const OBJECTS = {
  [ObjectKind.Text]: {
    text: { type: "words", required: true },
    at: { type: "point" },
    size: SIZE,
    color: COLOR,
    align: { type: "align" },
    ...TEXT_STYLE,
    layer: LAYER,
  },
  [ObjectKind.Code]: {
    text: { type: "words", required: true },
    at: { type: "point" },
    size: { type: "positive", default: 3 },
    color: COLOR,
    layer: LAYER,
  },
  ...outlinedObjects(),
  [ObjectKind.Circle]: {
    ...LABELED,
    radius: { type: "positive", default: 5 },
    size: AUTO_SIZE,
    color: COLOR,
    solid: FLAG,
    layer: LAYER,
  },
  [ObjectKind.Line]: LINE,
  [ObjectKind.Arrow]: LINE,
  [ObjectKind.Icon]: {
    name: { type: "icon", required: true },
    at: { type: "point" },
    size: { type: "positive", default: 12 },
    color: COLOR,
    layer: LAYER,
  },
  [ObjectKind.Bars]: {
    values: { type: "heights", required: true },
    at: { type: "point" },
    width: { type: "positive" },
    height: { type: "positive", default: 24 },
    color: { type: "color", default: Color.Blue },
    labels: LABELS,
    layer: LAYER,
  },
  [ObjectKind.Pie]: {
    values: { type: "heights", required: true },
    at: { type: "point" },
    radius: { type: "positive", default: 12 },
    labels: LABELS,
    layer: LAYER,
  },
  [ObjectKind.Plot]: {
    values: { type: "numbers", required: true },
    at: { type: "point" },
    width: { type: "positive", default: 40 },
    height: { type: "positive", default: 22 },
    color: { type: "color", default: Color.Blue },
    labels: LABELS,
    layer: LAYER,
  },
  [ObjectKind.Table]: {
    rows: { type: "rows", required: true },
    at: { type: "point" },
    width: { type: "positive" },
    height: { type: "positive" },
    size: AUTO_SIZE,
    color: COLOR,
    header: { type: "flag", default: true },
    layer: LAYER,
  },
} as const satisfies Record<MakeableKind, Signature>;

export function isMakeable(kind: ObjectKind): kind is MakeableKind {
  return Object.hasOwn(OBJECTS, kind);
}

export const MAKEABLE = Object.values(ObjectKind).filter(isMakeable);

export const PLACEMENTS = {
  to_edge: { edge: { type: "side", required: true }, gap: { type: "number", default: 3 } },
  next_to: {
    other: { type: "object", required: true },
    side: { type: "side", default: Side.Down },
    gap: { type: "number", default: 2 },
  },
  move_to: { place: { type: "place", required: true } },
  shift: { x: { type: "number", default: 0 }, y: { type: "number", default: 0 } },
} as const satisfies Record<string, Signature>;

export type PlacementName = keyof typeof PLACEMENTS;

export function isPlacement(name: string): name is PlacementName {
  return Object.hasOwn(PLACEMENTS, name);
}
