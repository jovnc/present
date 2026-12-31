import type { FigureObject } from "./object";
import { ObjectKind } from "./shape";
import { isOutlined, type OutlinedKind } from "./shapes";

export type Ability =
  | "moves"
  | "draws"
  | "grows"
  | "hasWords"
  | "hasLines"
  | "swaps"
  | "takesTyping"
  | "isOnlyWords";

const ABILITIES: Record<Exclude<ObjectKind, OutlinedKind>, readonly Ability[]> = {
  [ObjectKind.Text]: ["moves", "draws", "hasWords", "takesTyping", "isOnlyWords"],
  [ObjectKind.Code]: ["moves", "draws", "hasWords", "hasLines", "takesTyping", "isOnlyWords"],
  [ObjectKind.Circle]: ["moves", "draws", "grows", "hasWords", "takesTyping"],
  [ObjectKind.Icon]: ["moves", "draws", "grows", "hasWords"],
  [ObjectKind.Line]: ["moves", "draws"],
  [ObjectKind.Arrow]: ["moves", "draws"],
  [ObjectKind.Bars]: ["moves", "grows", "swaps"],
  [ObjectKind.Pie]: ["moves", "grows"],
  [ObjectKind.Plot]: ["moves", "draws"],
  [ObjectKind.Table]: ["moves"],
  [ObjectKind.Bar]: ["grows", "takesTyping"],
  [ObjectKind.Slice]: ["grows", "takesTyping"],
  [ObjectKind.Cell]: ["hasWords", "takesTyping"],
};

export function can(kind: ObjectKind, ability: Ability): boolean {
  return ABILITIES[isOutlined(kind) ? ObjectKind.Circle : kind].includes(ability);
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
