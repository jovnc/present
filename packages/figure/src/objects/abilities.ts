import type { FigureObject } from "./object";
import { ObjectKind } from "./shape";
import { isOutlined, type OutlinedKind } from "./shapes";

export type Ability =
  | "moves"
  | "recolors"
  | "draws"
  | "grows"
  | "hasWords"
  | "hasLines"
  | "swaps"
  | "takesTyping"
  | "isOnlyWords";

const ABILITIES: Record<Exclude<ObjectKind, OutlinedKind>, readonly Ability[]> = {
  [ObjectKind.Text]: ["moves", "recolors", "draws", "hasWords", "takesTyping", "isOnlyWords"],
  [ObjectKind.Code]: [
    "moves",
    "recolors",
    "draws",
    "hasWords",
    "hasLines",
    "takesTyping",
    "isOnlyWords",
  ],
  [ObjectKind.Circle]: ["moves", "recolors", "draws", "grows", "hasWords", "takesTyping"],
  [ObjectKind.Icon]: ["moves", "recolors", "draws", "grows", "hasWords"],
  [ObjectKind.Image]: ["moves", "grows"],
  [ObjectKind.Line]: ["moves", "recolors", "draws"],
  [ObjectKind.Arrow]: ["moves", "recolors", "draws"],
  [ObjectKind.Bars]: ["moves", "recolors", "grows", "swaps"],
  [ObjectKind.Pie]: ["moves", "recolors", "grows"],
  [ObjectKind.Plot]: ["moves", "recolors", "draws"],
  [ObjectKind.Table]: ["moves", "recolors"],
  [ObjectKind.Bar]: ["recolors", "grows", "takesTyping"],
  [ObjectKind.Slice]: ["recolors", "grows", "takesTyping"],
  [ObjectKind.Cell]: ["recolors", "hasWords", "takesTyping"],
};

export function can(kind: ObjectKind, ability: Ability): boolean {
  return ABILITIES[isOutlined(kind) ? ObjectKind.Circle : kind].includes(ability);
}

export function takesColor({ shape }: FigureObject): boolean {
  return can(shape.kind, "recolors");
}

export function takesTyping({ shape }: FigureObject): boolean {
  return can(shape.kind, "takesTyping");
}

export function hasTypedWords(object: FigureObject): boolean {
  return takesTyping(object) && can(object.shape.kind, "hasWords");
}

export function isOnlyWords({ shape }: FigureObject): boolean {
  return can(shape.kind, "isOnlyWords");
}
