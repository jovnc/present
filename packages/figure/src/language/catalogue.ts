import { ObjectKind, type OutlinedKind, type PartKind } from "../objects/shape";
import { Color, Side } from "../objects/slide";
import type { Signature } from "./signature";

export type MakeableKind = Exclude<ObjectKind, PartKind>;

const COLOR = { type: "color", default: Color.Ink } as const;
const FLAG = { type: "flag", default: false } as const;
const SIZE = { type: "positive", default: 4 } as const;
const AUTO_SIZE = { type: "positive" } as const;
const LAYER = { type: "number", default: 0, by: "name" } as const;
const LABELS = { type: "labels", default: [], by: "name" } as const;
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

const OUTLINED = {
  [ObjectKind.Box]: outlined(20, 12),
  [ObjectKind.Pill]: outlined(20, 8),
  [ObjectKind.Ellipse]: outlined(20, 12),
  [ObjectKind.Triangle]: outlined(16, 14),
  [ObjectKind.Diamond]: outlined(22, 16),
  [ObjectKind.Hexagon]: outlined(20, 14),
  [ObjectKind.Star]: outlined(14, 14),
  [ObjectKind.Chevron]: outlined(22, 10),
  [ObjectKind.Cylinder]: outlined(14, 16),
  [ObjectKind.Cloud]: outlined(22, 14),
  [ObjectKind.Bubble]: outlined(24, 14),
  [ObjectKind.Page]: outlined(14, 18),
} as const satisfies Record<OutlinedKind, Signature>;

export const OBJECTS = {
  [ObjectKind.Text]: {
    text: { type: "words", required: true },
    at: { type: "point" },
    size: SIZE,
    color: COLOR,
    align: { type: "align" },
    bold: FLAG,
    layer: LAYER,
  },
  [ObjectKind.Code]: {
    text: { type: "words", required: true },
    at: { type: "point" },
    size: { type: "positive", default: 3 },
    color: COLOR,
    layer: LAYER,
  },
  ...OUTLINED,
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

export function isOutlined(kind: ObjectKind): kind is OutlinedKind {
  return Object.hasOwn(OUTLINED, kind);
}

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

export const TIMING = {
  duration: { type: "nonNegative", default: 0.6 },
  delay: { type: "nonNegative", default: 0 },
} as const satisfies Signature;

export const ANIMATIONS = {
  fade_in: TIMING,
  fade_out: TIMING,
  draw: TIMING,
  grow: TIMING,
  glide_to: {
    place: { type: "place", required: true },
    side: { type: "side" },
    gap: { type: "number", default: 2 },
    shift: { type: "point" },
    ...TIMING,
  },
  recolor: { color: { type: "color", required: true }, ...TIMING },
  pulse: { color: { type: "color", default: Color.Orange }, ...TIMING },
  change_to: { text: { type: "words", required: true }, ...TIMING },
  highlight: {
    line: { type: "whole", required: true },
    last: { type: "whole" },
    ...TIMING,
  },
  swap: {
    first: { type: "whole", required: true },
    second: { type: "whole", required: true },
    ...TIMING,
  },
} as const satisfies Record<string, Signature>;

export type PlacementName = keyof typeof PLACEMENTS;
export type AnimationName = keyof typeof ANIMATIONS;

const COMMON = ["fade_in", "fade_out", "recolor", "pulse"] as const;
const ON_WORDS = [...COMMON, "glide_to", "change_to", "draw"] as const;

const SUPPORTED: Record<Exclude<ObjectKind, OutlinedKind>, readonly AnimationName[]> = {
  [ObjectKind.Text]: ON_WORDS,
  [ObjectKind.Code]: [...ON_WORDS, "highlight"],
  [ObjectKind.Circle]: [...ON_WORDS, "grow"],
  [ObjectKind.Icon]: [...ON_WORDS, "grow"],
  [ObjectKind.Line]: [...COMMON, "glide_to", "draw"],
  [ObjectKind.Arrow]: [...COMMON, "glide_to", "draw"],
  [ObjectKind.Bars]: [...COMMON, "glide_to", "grow", "swap"],
  [ObjectKind.Pie]: [...COMMON, "glide_to", "grow"],
  [ObjectKind.Plot]: [...COMMON, "glide_to", "draw"],
  [ObjectKind.Table]: [...COMMON, "glide_to"],
  [ObjectKind.Bar]: [...COMMON, "grow"],
  [ObjectKind.Slice]: [...COMMON, "grow"],
  [ObjectKind.Cell]: [...COMMON, "change_to"],
};

export function supports(kind: ObjectKind, name: string): boolean {
  if (!isAnimation(name)) return isPlacement(name) && isMakeable(kind);
  return (isOutlined(kind) ? SUPPORTED[ObjectKind.Circle] : SUPPORTED[kind]).includes(name);
}

export function isAnimation(name: string): name is AnimationName {
  return Object.hasOwn(ANIMATIONS, name);
}

export function isPlacement(name: string): name is PlacementName {
  return Object.hasOwn(PLACEMENTS, name);
}
