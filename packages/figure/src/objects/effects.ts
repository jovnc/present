import type { Change } from "./shape";

export const RESTING = { x: 0, y: 0, opacity: 1, drawn: 1, grown: 1, slot: 0 };

export const ENTRANCES = ["opacity", "drawn", "grown"] as const;

export type NumberEffect = keyof typeof RESTING;

export type NumberChange = Extract<Change, { property: NumberEffect }>;

export function isNumberChange(change: Change): change is NumberChange {
  return Object.hasOwn(RESTING, change.property);
}
