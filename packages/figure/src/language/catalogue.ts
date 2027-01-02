import { PROPERTIES } from "../objects/properties";
import { ObjectKind, type PartKind } from "../objects/shape";
import { type OutlinedKind, SHAPES } from "../objects/shapes";
import { Color, Side } from "../objects/slide";
import type { Signature } from "./signature";

export type MakeableKind = Exclude<ObjectKind, PartKind>;

const COLOR = { type: "color", default: Color.Ink } as const;
const LABELS = { type: "labels", default: [], by: "name" } as const;
const { bend, bold, dashed, italic, layer, radius, rotation, size, solid, underline } = PROPERTIES;
const LABELED = {
  text: { type: "words", default: "" },
  at: { type: "point" },
} as const satisfies Signature;
const SHAPE_LOOK = { size, color: COLOR, solid, rotation, layer } as const satisfies Signature;
const LINE = {
  at: { type: "place", required: true },
  to: { type: "place", required: true },
  color: COLOR,
  bend,
  dashed,
  layer,
} as const satisfies Signature;

function outlined(width: number, height: number) {
  return {
    ...LABELED,
    width: { ...PROPERTIES.width, default: width },
    height: { ...PROPERTIES.height, default: height },
    ...SHAPE_LOOK,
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
    size: { ...size, default: 4 },
    color: COLOR,
    align: { type: "align" },
    bold,
    italic,
    underline,
    rotation,
    layer,
  },
  [ObjectKind.Code]: {
    text: { type: "words", required: true },
    at: { type: "point" },
    size: { ...size, default: 3 },
    color: COLOR,
    rotation,
    layer,
  },
  ...outlinedObjects(),
  [ObjectKind.Circle]: {
    ...LABELED,
    radius: { ...radius, default: 5 },
    ...SHAPE_LOOK,
  },
  [ObjectKind.Line]: LINE,
  [ObjectKind.Arrow]: LINE,
  [ObjectKind.Icon]: {
    name: { type: "icon", required: true },
    at: { type: "point" },
    size: { ...size, default: 12 },
    color: COLOR,
    rotation,
    layer,
  },
  [ObjectKind.Image]: {
    name: { type: "image", required: true },
    at: { type: "point" },
    width: { ...PROPERTIES.width, default: 40 },
    height: { ...PROPERTIES.height, default: 30 },
    rotation,
    layer,
  },
  [ObjectKind.Bars]: {
    values: { type: "heights", required: true },
    at: { type: "point" },
    width: PROPERTIES.width,
    height: { ...PROPERTIES.height, default: 24 },
    color: { type: "color", default: Color.Blue },
    labels: LABELS,
    layer,
  },
  [ObjectKind.Pie]: {
    values: { type: "heights", required: true },
    at: { type: "point" },
    radius: { ...radius, default: 12 },
    labels: LABELS,
    layer,
  },
  [ObjectKind.Plot]: {
    values: { type: "numbers", required: true },
    at: { type: "point" },
    width: { ...PROPERTIES.width, default: 40 },
    height: { ...PROPERTIES.height, default: 22 },
    color: { type: "color", default: Color.Blue },
    labels: LABELS,
    layer,
  },
  [ObjectKind.Table]: {
    rows: { type: "rows", required: true },
    at: { type: "point" },
    width: PROPERTIES.width,
    height: PROPERTIES.height,
    size,
    color: COLOR,
    header: { type: "flag", default: true },
    layer,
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
