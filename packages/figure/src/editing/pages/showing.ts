import type { PageMoves } from "../../language/pages";
import type { WebPage } from "../../language/values";
import type { Figure } from "../../run";
import { movesPagesAlike } from "../program/pages";
import { playsAlike } from "../slide/moving/score";

export type PageShowing = NonNullable<PageMoves["entering"]> & { step: number };

export function pageAt({ pageMoves }: Figure, step: number): PageShowing | null {
  const from = pageMoves.findLastIndex(({ entering }, index) => index <= step && entering);
  const entering = pageMoves[from]?.entering;
  return entering ? { ...entering, step: from } : null;
}

export function pagesIn({ pageMoves }: Figure): WebPage[] {
  return [...new Set(pageMoves.flatMap(({ entering }) => entering?.page ?? []))];
}

export function changesOnlyPages(
  before: Figure,
  after: Figure | null,
  pageMoves: readonly PageMoves[],
): after is Figure {
  return (
    after !== null &&
    movesPagesAlike(pageMoves, after.pageMoves) &&
    playsAlike(before, after, new Set())
  );
}
