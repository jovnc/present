import type { Timeline } from "../animation/timeline";
import type { Measure } from "../objects/boxes";
import type { FigureObject } from "../objects/object";
import type { Span, Statement } from "../syntax/tree";
import type { PageCall } from "./pages";
import type { Scope } from "./scope";
import type { Numeric, Value } from "./values";

export type Run = {
  readonly measure: Measure;
  readonly overrides: ReadonlyMap<number, Numeric>;
  readonly timeline: Timeline;
  readonly objects: FigureObject[];
  readonly groups: { members: readonly Value[]; call: Span }[];
  readonly pageCalls: PageCall[];
  readonly calls: (Span & { call: Span })[];
  readonly spend: (at: Span, cost?: number) => void;
  readonly onStatement: (statement: Statement, scope: Scope) => void;
  statement: Span;
};

const BULK = 32;

export function bulkCost(size: number): number {
  return Math.floor(size / BULK);
}
