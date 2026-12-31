import { ObjectKind } from "./shape";
import { isOutlined, type OutlinedKind } from "./shapes";

export type Ability = "moves" | "draws" | "grows" | "hasWords" | "hasLines" | "swaps";

const ABILITIES: Record<Exclude<ObjectKind, OutlinedKind>, readonly Ability[]> = {
  [ObjectKind.Text]: ["moves", "draws", "hasWords"],
  [ObjectKind.Code]: ["moves", "draws", "hasWords", "hasLines"],
  [ObjectKind.Circle]: ["moves", "draws", "grows", "hasWords"],
  [ObjectKind.Icon]: ["moves", "draws", "grows", "hasWords"],
  [ObjectKind.Line]: ["moves", "draws"],
  [ObjectKind.Arrow]: ["moves", "draws"],
  [ObjectKind.Bars]: ["moves", "grows", "swaps"],
  [ObjectKind.Pie]: ["moves", "grows"],
  [ObjectKind.Plot]: ["moves", "draws"],
  [ObjectKind.Table]: ["moves"],
  [ObjectKind.Bar]: ["grows"],
  [ObjectKind.Slice]: ["grows"],
  [ObjectKind.Cell]: ["hasWords"],
};

export function can(kind: ObjectKind, ability: Ability): boolean {
  return ABILITIES[isOutlined(kind) ? ObjectKind.Circle : kind].includes(ability);
}
