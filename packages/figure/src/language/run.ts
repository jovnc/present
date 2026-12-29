import type { Measure } from "../figure/boxes";
import type { FigureObject } from "../figure/object";
import type { Timeline } from "../figure/timeline";
import type { Span, Statement } from "../syntax/tree";
import type { Scope } from "./scope";
import type { Numeric, Value } from "./values";

export type Run = {
  readonly measure: Measure;
  readonly overrides: ReadonlyMap<number, Numeric>;
  readonly timeline: Timeline;
  readonly objects: FigureObject[];
  readonly groups: { members: readonly Value[]; call: Span }[];
  readonly calls: (Span & { call: Span })[];
  readonly spend: (at: Span, cost?: number) => void;
  readonly onStatement: (statement: Statement, scope: Scope) => void;
  statement: Span;
};

const BULK = 32;

export function bulkCost(size: number): number {
  return Math.floor(size / BULK);
}
