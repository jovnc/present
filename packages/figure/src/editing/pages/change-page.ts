import type { SyntaxNode } from "@lezer/common";

import { PageEntrance, type PageMoves } from "../../language/pages";
import { WebPage } from "../../language/values";
import type { Side } from "../../objects/slide";
import type { Figure } from "../../run";
import { isSpan } from "../program/blocks";
import { argumentOf, callAt } from "../program/calls";
import { createCutter } from "../program/cut";
import { type Edit, edited, insertAt } from "../program/edits";
import { changesOnlyPages } from "./showing";

export type Arrival =
  | { entrance: PageEntrance.Slide | PageEntrance.Load }
  | { entrance: PageEntrance.Push; from: Side.Left | Side.Right };

const PARAMETER = "page";

export function changeAddress(figure: Figure, page: WebPage, address: string): Figure | null {
  const { program, pageMoves } = figure;
  const argument = argumentOf(program, page.made.call, PARAMETER, [PARAMETER])?.value;
  if (!argument) return null;
  const elsewhere = textsSaying(figure, page.name);
  const places = argument.name === "String" ? [argument] : [...elsewhere, argument];
  const renamed = new WebPage(address, page.made);
  const moved = pageMoves.map(({ entering, camera }) => ({
    entering: entering?.page === page ? { ...entering, page: renamed } : entering,
    camera: camera?.page === page ? { ...camera, page: renamed } : camera,
  }));
  for (const { from, to } of places) {
    const next = edited(figure, [{ from, to, insert: JSON.stringify(address) }]);
    if (changesOnlyPages(figure, next, moved)) return next;
  }
  return null;
}

export function changeArrival(figure: Figure, step: number, arrival: Arrival): Figure | null {
  const { pageMoves } = figure;
  const move = pageMoves[step];
  if (!move?.entering) return null;
  const { page, source, callers } = move.entering;
  const moved = pageMoves.with(step, { ...move, entering: { page, ...arrival, source, callers } });
  for (const edits of editsArriving(figure, move.entering, arrival)) {
    const next = edited(figure, edits);
    if (changesOnlyPages(figure, next, moved)) return next;
  }
  return null;
}

function* editsArriving(
  figure: Figure,
  { page, source }: NonNullable<PageMoves["entering"]>,
  arrival: Arrival,
): Generator<Edit[]> {
  const written = writeArrival(arrival);
  if (isSpan(source, page.made.call)) {
    yield [insertAt(source.to, `.${written}`)];
    return;
  }
  const call = callAt(figure.program, source);
  const verb = call?.firstChild?.getChild("PropertyName");
  if (!call || !verb) return;
  if (arrival.entrance === PageEntrance.Slide) {
    const cutter = createCutter(figure, { step: 0, seconds: 0 });
    if (cutter.dropCall(call)) yield cutter.edits();
  }
  yield [{ from: verb.from, to: call.to, insert: written }];
}

function writeArrival(arrival: Arrival): string {
  return `${arrival.entrance}_in(${"from" in arrival ? arrival.from : ""})`;
}

function textsSaying({ program: { source, tree } }: Figure, words: string): SyntaxNode[] {
  const texts: SyntaxNode[] = [];
  tree.topNode.cursor().iterate(({ name, node, from, to }) => {
    if (name === "String" && source.slice(from + 1, to - 1) === words) texts.push(node);
  });
  return texts;
}
