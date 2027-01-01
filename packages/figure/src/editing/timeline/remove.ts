import type { PageMoves } from "../../language/pages";
import type { WebPage } from "../../language/values";
import type { Clip, FigureObject } from "../../objects/object";
import { type Figure, runProgram } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isCall, isSpan, spotOf } from "../program/blocks";
import { callAt, statementAt } from "../program/calls";
import { createCutter, type Cutter } from "../program/cut";
import { above, edited, insertAt } from "../program/edits";
import { movesPagesAlike, NO_PAGE_MOVES } from "../program/pages";
import { isInLoop, type Round, roundsOf, testFor, testForStep, when } from "../program/repeats";
import { dropObjects } from "../slide/adding/remove";
import { isNear } from "../slide/moving/positions";
import { playsAlike } from "../slide/moving/score";
import { type Play, type Timing, turnsOf } from "./plays";
import { SAME_TIME } from "./times";

export function removePlay(figure: Figure, play: Play): Figure | null {
  const removed = cutPlay(figure, play);
  return removed && playsAlike(figure, removed, new Set(), isPartOf(play)) ? removed : null;
}

export function cutPlay(figure: Figure, play: Play): Figure | null {
  const { source, step } = play;
  const turns = turnsOf(figure).filter((turn) => isSpan(turn.source, source));
  const gone = turns.filter((turn) => isDuring(turn, play));
  if (gone.length < turns.length) return skipRounds(figure, source, gone);
  const cutter = createCutter(figure, { step, seconds: 0 });
  return dropAnimations(figure, cutter, [source]) ? edited(figure, cutter.edits()) : null;
}

export function isPartOf(play: Play): (clip: Clip) => boolean {
  return (clip) => isSpan(clip.source, play.source) && isDuring(startAndEnd(clip), play);
}

function isDuring({ step, start, end }: Timing, play: Timing): boolean {
  return step === play.step && start >= play.start - SAME_TIME && end <= play.end + SAME_TIME;
}

function startAndEnd({ step, seconds, duration }: Clip): Timing {
  return { step, start: seconds, end: seconds + duration };
}

export function removeStep(figure: Figure, step: number): Figure | null {
  const { objects, stepLengths, stepStarts } = figure;
  const start = stepStarts[step - 1]?.at(-1);
  if (!start) return null;
  const gone = new Set(objects.filter(({ made }) => made.step === step));
  const isShared = stepStarts.filter((lines) => isSpan(lines.at(-1), start)).length > 1;
  const removed = isShared ? skipRound(figure, start, step) : cutStep(figure, start, step, gone);
  const lengths = stepLengths.toSpliced(step, 1);
  const isClean =
    removed?.stepLengths.length === lengths.length &&
    removed.stepLengths.every((length, index) => isNoLonger(length, lengths[index] ?? 0)) &&
    playsAlike(figure, removed, gone, (clip) => clip.step === step, step) &&
    movesPagesAlike(pageMovesWithout(figure, step), removed.pageMoves);
  return isClean ? removed : null;
}

function pageMovesWithout({ pageMoves }: Figure, step: number): PageMoves[] {
  const gone = pageMadeIn(pageMoves, step);
  const isKept = (move: { page: WebPage } | null) => move?.page !== gone;
  return pageMoves.toSpliced(step, 1).map(({ entering, camera }) => ({
    entering: isKept(entering) ? entering : null,
    camera: isKept(camera) ? camera : null,
  }));
}

function pageMadeIn(pageMoves: readonly PageMoves[], step: number): WebPage | undefined {
  const page = pageMoves[step]?.entering?.page;
  return page?.made.step === step ? page : undefined;
}

function isNoLonger(length: number, before: number): boolean {
  return length < before || isNear(length, before);
}

function cutStep(
  figure: Figure,
  start: Span,
  step: number,
  gone: ReadonlySet<FigureObject>,
): Figure | null {
  const { program, objects } = figure;
  const clips = objects.filter((object) => !gone.has(object)).flatMap((object) => object.clips);
  const played = clips.filter((clip) => clip.step === step).map(({ source }) => source);
  const cutter = createCutter(figure, { step, seconds: Infinity }, gone);
  const isDropped =
    dropObjects(figure, cutter, gone) &&
    dropAnimations(figure, cutter, played) &&
    dropPageMoves(figure, cutter, step) &&
    [...waitsOnlyIn(figure, step), start].every((line) => {
      const statement = statementAt(program, line);
      return statement !== null && cutter.dropStatement(statement);
    });
  return isDropped ? edited(figure, cutter.edits()) : null;
}

function waitsOnlyIn({ program, measure }: Figure, step: number): Statement[] {
  const steps = new Map<Statement, Set<number>>();
  runProgram(program, measure, {
    onStatement: (statement, { run }) => {
      if (!isCall(statement, "wait")) return;
      const { step: now } = run.timeline.now();
      steps.set(statement, (steps.get(statement) ?? new Set()).add(now));
    },
  });
  return [...steps].flatMap(([wait, used]) => {
    const isAlone = isSpan(statementAt(program, wait) ?? undefined, wait);
    return isAlone && used.size === 1 && used.has(step) ? wait : [];
  });
}

function skipRound(figure: Figure, start: Span, step: number): Figure | null {
  const test = testForStep(figure, step);
  if (!test) return null;
  const leave = isInLoop(figure.program, start) ? "continue" : "return";
  return edited(figure, [above(figure.program.source, start, when(test, leave))]);
}

function skipRounds(figure: Figure, source: Span, gone: readonly Play[]): Figure | null {
  const { program } = figure;
  const spot = spotOf(program, source);
  const statement = spot?.block[spot.index];
  if (!statement) return null;
  const rounds = roundsOf(figure, statement);
  const isSkipped = ({ order }: Round, index: number) => {
    const next = rounds[index + 1]?.order ?? Infinity;
    return gone.some((turn) => order <= turn.order && turn.order < next);
  };
  const test = testFor(rounds, isSkipped);
  if (!test) return null;
  const { from, insert } = above(program.source, statement, `if ${test.fails}:`);
  return edited(figure, [insertAt(from, `${insert}    `)]);
}

function dropPageMoves({ program, pageMoves }: Figure, cutter: Cutter, step: number): boolean {
  const { entering, camera } = pageMoves[step] ?? NO_PAGE_MOVES;
  const made = pageMadeIn(pageMoves, step);
  const drops = (source: Span, drop: Cutter["drop"]) => {
    const call = callAt(program, source);
    return call !== null && drop(call);
  };
  if (made && !drops(made.made.call, cutter.drop)) return false;
  return [entering ?? [], camera ?? []]
    .flat()
    .every(({ source, page }) => page === made || drops(source, cutter.dropCall));
}

function dropAnimations({ program }: Figure, cutter: Cutter, sources: readonly Span[]): boolean {
  const calls = new Map(sources.map((source) => [`${source.from} ${source.to}`, source]));
  return [...calls.values()].every((source) => {
    const call = callAt(program, source);
    return call !== null && cutter.dropCall(call);
  });
}
