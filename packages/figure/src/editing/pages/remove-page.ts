import type { WebPage } from "../../language/values";
import type { Figure } from "../../run";
import { isSpan } from "../program/blocks";
import { callAt } from "../program/calls";
import { createCutter } from "../program/cut";
import { edited } from "../program/edits";
import { changesOnlyPages } from "./showing";

export function removePage(figure: Figure, page: WebPage): Figure | null {
  const { program, pageMoves } = figure;
  const isGone = (move: { page: WebPage } | null) => move?.page === page;
  const made = callAt(program, page.made.call);
  const cutter = createCutter(figure, { step: page.made.step, seconds: 0 });
  if (!made || !cutter.drop(made)) return null;
  const calls = pageMoves
    .flatMap(({ entering, camera }) => [entering ?? [], camera ?? []].flat())
    .filter((move) => isGone(move) && !isSpan(move.source, page.made.call));
  for (const { source } of calls) {
    const call = callAt(program, source);
    if (!call || !cutter.dropCall(call)) return null;
  }
  const next = edited(figure, cutter.edits());
  const left = pageMoves.map(({ entering, camera }) => ({
    entering: isGone(entering) ? null : entering,
    camera: isGone(camera) ? null : camera,
  }));
  return changesOnlyPages(figure, next, left) ? next : null;
}
