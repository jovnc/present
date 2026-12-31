import type { Measure } from "../figure/boxes";
import type { FigureObject } from "../figure/object";
import type { Timeline } from "../figure/timeline";
import type { Span } from "../syntax/tree";

export type Run = {
  readonly measure: Measure;
  readonly timeline: Timeline;
  readonly objects: FigureObject[];
  readonly calls: (Span & { call: Span })[];
  readonly spend: (at: Span, cost?: number) => void;
  statement: Span;
};

const BULK = 32;

export function bulkCost(size: number): number {
  return Math.floor(size / BULK);
}
