import type { FigureObject } from "../../figure/object";
import { type Figure, runProgram } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isCall, isSpan } from "../program/blocks";
import { callAt, statementAt } from "../program/calls";
import { createCutter, type Cutter } from "../program/cut";
import { above, edited } from "../program/edits";
import { isInLoop, testForStep, when } from "../program/repeats";
import { isNear } from "../slide/positions";
import { dropObjects } from "../slide/remove";
import { playsAlike } from "../slide/score";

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
    playsAlike(figure, removed, gone, (clip) => clip.step === step, step);
  return isClean ? removed : null;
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

function dropAnimations({ program }: Figure, cutter: Cutter, sources: readonly Span[]): boolean {
  const calls = new Map(sources.map((source) => [`${source.from} ${source.to}`, source]));
  return [...calls.values()].every((source) => {
    const call = callAt(program, source);
    return call !== null && cutter.dropCall(call);
  });
}
