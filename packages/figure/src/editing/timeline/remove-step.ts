import { isHidden } from "../../animation/progress";
import type { FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isSpan, isWithin } from "../program/blocks";
import { statementAt } from "../program/calls";
import { createCutter, type Cutter, type Filling } from "../program/cut";
import { above, below, type Edit, edited } from "../program/edits";
import { isInLoop, roundsOf, testFor, testForStep, when } from "../program/repeats";
import { dropObjects, removeObjects } from "../slide/adding/remove";
import {
  closed,
  dropCalls,
  dropPageMoves,
  isShared,
  onlyRunIn,
  startOf,
  unless,
  waitsAmong,
} from "./cut-step";
import { dropEmptied, dropHeadings, dropUnused } from "./leftovers";
import { keepsOtherSteps } from "./other-steps";
import { type Doing, doingsIn, leavingIn, listsClearedIn, Need, spansDoing } from "./played";
import { type Seen, whenSeen } from "./seen";

enum Way {
  Cut,
  Empty,
  Hide,
}

type Ready = {
  figure: Figure;
  step: number;
  way: Way;
  seen: Seen;
  gone: ReadonlySet<FigureObject>;
  stuck: readonly FigureObject[];
  doings: readonly Doing[];
  ran: readonly Statement[];
};

type Check = (after: Figure) => boolean;

export function removeStep(figure: Figure, step: number): Figure | null {
  if (figure.stepLengths.length === 1) return null;
  const keepsOthers = keepsOtherSteps(figure, step);
  for (const way of [Way.Cut, Way.Empty, Way.Hide]) {
    const removed = removedFrom(readyFor(figure, step, way), keepsOthers);
    if (removed) return removed;
  }
  return null;
}

function removedFrom(ready: Ready, keepsOthers: Check): Figure | null {
  const cut = cutOut(ready, keepsOthers);
  const hidden = cut ? null : withHidden(ready);
  if (!hidden) return cut;
  const isSame = hidden === ready;
  return (isSame ? null : cutOut(hidden, keepsOthers)) ?? joinWithNext(hidden, keepsOthers);
}

function readyFor(figure: Figure, step: number, way: Way): Ready {
  const seen = whenSeen(figure);
  const only = new Set(figure.objects.filter((object) => seen.only(object, step)));
  const isAllOnly = (isMade: (object: FigureObject) => boolean) =>
    figure.objects.filter(isMade).every((object) => only.has(object));
  const canGo = ({ made }: FigureObject) =>
    isAllOnly((other) => isSpan(other.made.lines[0], made.lines[0])) ||
    isAllOnly((other) => isSpan(other.made.call, made.call));
  const gone = new Set(way === Way.Hide ? [] : [...only].filter(canGo));
  const stuck = [...only].filter((object) => !gone.has(object) && !isHidden(object, object.made));
  const doings = doingsIn(figure, seen, gone, step);
  return { figure, step, way, seen, gone, stuck, doings, ran: onlyRunIn(figure, step) };
}

function withHidden(ready: Ready): Ready | null {
  const { figure, step, way, stuck } = ready;
  if (stuck.length === 0) return ready;
  // Each hide() goes right below the line that makes its thing, so the last one goes in first.
  const hidden = stuck.toReversed().reduce<Figure | null>((now, { id }) => {
    const object = now?.objects[id];
    return object ? removeObjects(now, [object], { step, seconds: Infinity }) : null;
  }, figure);
  return hidden && readyFor(hidden, step, way);
}

function cutOut(ready: Ready, isRight: Check): Figure | null {
  const { figure, step, seen } = ready;
  const cut = withoutStep(ready, null);
  if (cut && isRight(cut)) return cut;
  const paths = leavingIn(figure, seen, step);
  if (paths.length === 0) return null;
  for (const at of listsClearedIn(figure, step + 1)) {
    const handed = withoutStep(ready, { at, paths });
    if (handed && isRight(handed)) return handed;
  }
  return null;
}

function joinWithNext(ready: Ready, isRight: Check): Figure | null {
  const { figure, step, doings } = ready;
  const start = figure.stepStarts[step]?.at(-1);
  if (!start) return null;
  const faded = isShared(figure, start) ? withFadeOut(ready) : null;
  if (faded && isRight(faded)) return faded;
  const joined = withoutStart(
    ready,
    start,
    doings.filter(({ need }) => need === Need.Gone || need === Need.None),
  );
  if (joined && isRight(joined)) return joined;
  let dropped = doings.filter(({ need }) => need === Need.Gone);
  let removed = withoutStart(ready, start, dropped);
  if (!removed || !isRight(removed)) return null;
  for (const doing of doings.filter(({ need }) => need === Need.None || need === Need.Lasts)) {
    const next = withoutStart(ready, start, [...dropped, doing]);
    if (!next || !isRight(next)) continue;
    dropped = [...dropped, doing];
    removed = next;
  }
  return removed;
}

function withFadeOut(ready: Ready): Figure | null {
  const { figure, step, seen } = ready;
  const [only, ...others] = leavingIn(figure, seen, step);
  const cut = only ? withoutStep(ready, null) : null;
  const start = cut && startOf(cut, step);
  if (!only || !start) return null;
  const leaving = others.length > 0 ? `Group(${[only, ...others].join(", ")})` : only;
  return edited(cut, [below(cut.program.source, start, `${leaving}.fade_out()`)]);
}

function withoutStep(ready: Ready, filling: Filling | null): Figure | null {
  const { figure, step, doings } = ready;
  const start = startOf(figure, step);
  const skipped = start ? [] : skipRound(figure, step);
  const cutter = cutterFor(ready, filling);
  const isCut =
    skipped !== null &&
    (!start || dropAll(figure, cutter, [start])) &&
    dropStep(
      ready,
      cutter,
      doings.filter(({ chain }) => !filling || !chain.some((call) => isWithin(filling.at, call))),
    );
  return isCut ? written(figure, cutter, skipped) : null;
}

function skipRound(figure: Figure, step: number): Edit[] | null {
  const { program, stepStarts } = figure;
  const lines = stepStarts[step - 1] ?? [];
  const line = lines.find((each) => isInLoop(program, each)) ?? lines.at(-1);
  const test = line && testFor(roundsOf(figure, line), (round) => round.step === step - 1);
  if (!test) return null;
  return [above(program.source, line, when(test, isInLoop(program, line) ? "continue" : "return"))];
}

function withoutStart(ready: Ready, start: Span, dropped: readonly Doing[]): Figure | null {
  const { figure, step } = ready;
  const cutter = cutterFor(ready);
  if (!dropStep(ready, cutter, dropped)) return null;
  if (!isShared(figure, start)) {
    const isCut = dropAll(figure, cutter, [start]);
    return isCut ? written(figure, cutter, gapAbove(figure, start)) : null;
  }
  const left = written(figure, cutter);
  const next = left?.stepStarts[step]?.at(-1);
  const test = left && testForStep(left, step + 1);
  return next && test ? edited(left, [unless(left, next, test)]) : null;
}

function written(figure: Figure, cutter: Cutter, others: readonly Edit[] = []): Figure | null {
  dropHeadings(figure, cutter);
  return closed(figure, [...cutter.edits(), ...others]);
}

function cutterFor({ figure, step, way, gone }: Ready, filling: Filling | null = null): Cutter {
  const isKept = (call: Span) =>
    figure.stepStarts.some((lines) => lines.some((line) => isWithin(call, line)));
  return createCutter(figure, { step, seconds: Infinity }, gone, {
    isKept,
    filling,
    isEmptying: way === Way.Empty,
  });
}

function dropStep(ready: Ready, cutter: Cutter, doings: readonly Doing[]): boolean {
  const { figure, step, gone, ran } = ready;
  return (
    dropObjects(figure, cutter, gone) &&
    dropCalls(
      figure,
      cutter,
      doings.map(({ call }) => call),
    ) &&
    dropPageMoves(figure, cutter, step) &&
    dropAll(figure, cutter, waitsAmong(figure, ran)) &&
    dropEmptied(figure, cutter) &&
    dropUnused(figure, cutter, ran, spansDoing(figure, gone))
  );
}

function dropAll({ program }: Figure, cutter: Cutter, lines: readonly Span[]): boolean {
  return lines.every((line) => {
    const statement = statementAt(program, line);
    return statement !== null && cutter.dropStatement(statement);
  });
}

function gapAbove({ program: { source } }: Figure, { from }: Span): Edit[] {
  const line = source.lastIndexOf("\n", from - 1) + 1;
  const [gap = ""] = /\n\s*\n$/.exec(source.slice(0, line)) ?? [];
  return gap === "" ? [] : [{ from: line - gap.length + 1, to: line, insert: "" }];
}
