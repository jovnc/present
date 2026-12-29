import type { Span } from "../syntax/tree";

export type Run = { readonly spend: (at: Span, cost?: number) => void; depth: number };

const BULK = 32;

export function bulkCost(size: number): number {
  return Math.floor(size / BULK);
}
