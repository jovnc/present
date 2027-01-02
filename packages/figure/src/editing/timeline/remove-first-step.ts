import { frameAt, isShown } from "../../animation/frame";
import { wholeOf } from "../../language/moving";
import type { PageMoves } from "../../language/pages";
import type { Clip, FigureObject, Making, Moment } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { callAt, statementAt } from "../program/calls";
import { createCutter, type Cutter } from "../program/cut";
import type { Edit } from "../program/edits";
import { movesPagesAlike, NO_PAGE_MOVES } from "../program/pages";
import { testForStep } from "../program/repeats";
import { dropObjects } from "../slide/adding/remove";
import { isNear } from "../slide/moving/positions";
import { areAlike, keepsLengths, regroups, rolesOf, roughly, turnsIn } from "../slide/moving/score";
import { closed, dropAnimations, isShared, unless, waitsOnlyIn } from "./cut-step";

const CLOSE = 0.01;

export function removeFirstStep(figure: Figure): Figure | null {
  const gone = onlySeenFirst(figure);
  const clips = figure.objects.filter((object) => !gone.has(object)).flatMap((each) => each.clips);
  const played = [
    ...new Map(
      clips.flatMap(({ step, source }) =>
        step === 0 ? [[`${source.from} ${source.to}`, source] as const] : [],
      ),
    ).values(),
  ];
  const without = (dropped: readonly Span[]) => {
    const removed = cutFirstStep(figure, gone, dropped);
    return removed && goesOnAlike(figure, removed, gone) ? removed : null;
  };
  const still = without(played);
  if (still) return still;
  let removed = without([]);
  let dropped: Span[] = [];
  for (const source of played) {
    const next = without([...dropped, source]);
    if (!next) continue;
    removed = next;
    dropped = [...dropped, source];
  }
  return removed;
}

function onlySeenFirst({ objects, stepLengths }: Figure): Set<FigureObject> {
  const later = [...stepLengths.keys()].slice(1);
  const isSeenLater = (object: FigureObject) =>
    later.some((step) => isShown(object, { step, seconds: Infinity }));
  return new Set(
    objects.filter((object) => {
      const whole = wholeOf(object);
      return isSeenFirst(whole) && !isSeenLater(whole);
    }),
  );
}

function isSeenFirst(object: FigureObject): boolean {
  const moments = [object, ...object.parts].flatMap(({ made, clips }) => [
    made,
    ...clips.flatMap((clip) => [clip, { ...clip, seconds: clip.seconds + clip.duration }]),
  ]);
  return moments.some((moment) => moment.step === 0 && isShown(object, moment));
}

function cutFirstStep(
  figure: Figure,
  gone: ReadonlySet<FigureObject>,
  dropped: readonly Span[],
): Figure | null {
  const { program, stepStarts } = figure;
  const start = stepStarts[0]?.at(-1);
  if (!start) return null;
  const skipped = isShared(figure, start) ? skipStart(figure, start) : [];
  if (!skipped) return null;
  const cutter = createCutter(figure, { step: 1, seconds: Infinity }, gone);
  const isDropped =
    dropObjects(figure, cutter, gone) &&
    dropAnimations(figure, cutter, dropped) &&
    dropFirstPageMoves(figure, cutter) &&
    [...waitsOnlyIn(figure, 0), ...(skipped.length > 0 ? [] : [start])].every((line) => {
      const statement = statementAt(program, line);
      return statement !== null && cutter.dropStatement(statement);
    });
  return isDropped ? closed(figure, [...cutter.edits(), ...skipped]) : null;
}

function skipStart(figure: Figure, start: Span): Edit[] | null {
  const test = testForStep(figure, 1);
  return test && [unless(figure, start, test)];
}

function dropFirstPageMoves({ program, pageMoves }: Figure, cutter: Cutter): boolean {
  const [{ entering, camera } = NO_PAGE_MOVES, next = NO_PAGE_MOVES, ...later] = pageMoves;
  const drops = (source: Span, drop: Cutter["drop"]) => {
    const call = callAt(program, source);
    return call !== null && drop(call);
  };
  const isLeft = entering !== null && next.entering !== null;
  const isBack = [next, ...later].some((moves) => moves.entering?.page === entering?.page);
  if (isLeft && !isBack) return drops(entering.page.made.call, cutter.drop);
  const isCameraGone = next.entering !== null || next.camera !== null;
  return [isLeft ? entering : [], (isCameraGone && camera) || []]
    .flat()
    .every(({ source }) => drops(source, cutter.dropCall));
}

function pageMovesWithoutFirst({ pageMoves }: Figure): PageMoves[] {
  const [first = NO_PAGE_MOVES, next = NO_PAGE_MOVES, ...later] = pageMoves;
  const camera = next.camera ?? (next.entering ? null : first.camera);
  return [{ entering: next.entering ?? first.entering, camera }, ...later];
}

function goesOnAlike(before: Figure, after: Figure, gone: ReadonlySet<FigureObject>): boolean {
  const kept = before.objects.filter((object) => !gone.has(object));
  const early = new Set(
    after.objects.flatMap(({ made, clips }, index) => {
      const then = kept[index];
      const first = clips.filter(({ step }) => step === 0);
      const count = then?.clips.filter(({ step }) => step === 1).length ?? 0;
      return [
        ...(then?.made.step === 0 ? [made] : []),
        ...first.slice(0, Math.max(0, first.length - count)),
      ];
    }),
  );
  const shift = (after.stepLengths[0] ?? 0) - (before.stepLengths[1] ?? 0);
  const timeAfter = (moment: Clip | Making) => {
    const { step, seconds } = moment;
    return early.has(moment) ? null : `${step} ${roughly(step === 0 ? seconds - shift : seconds)}`;
  };
  const waits = before.waits.flatMap(([step, seconds]) =>
    step === 0 ? [] : [[step - 1, seconds]],
  );
  const shifted = { ...before, stepLengths: before.stepLengths.slice(1) };
  return (
    kept.length === after.objects.length &&
    keepsLengths(shifted, after, new Set([0])) &&
    waits.join() === after.waits.join() &&
    areAlike(
      rolesOf(kept, {
        isCut: ({ step }) => step === 0,
        momentOf: ({ step }) => [Math.max(0, step - 1)],
      }),
      rolesOf(after.objects, { isCut: (clip) => early.has(clip) }),
    ) &&
    turnsIn(kept, timeOnceMoved).join() === turnsIn(after.objects, timeAfter).join() &&
    !regroups([before, kept], [after, after.objects]) &&
    movesPagesAlike(pageMovesWithoutFirst(before), after.pageMoves) &&
    after.stepLengths.every((_, step) => looksAlike(before, after, step, gone))
  );
}

function looksAlike(
  before: Figure,
  after: Figure,
  step: number,
  gone: ReadonlySet<FigureObject>,
): boolean {
  const [then, now] = [lookOf(before, step + 1, gone), lookOf(after, step, new Set())];
  return (
    then.words === now.words &&
    then.numbers.every((each, index) => isNear(each, now.numbers[index] ?? Number.NaN, CLOSE))
  );
}

function lookOf(figure: Figure, step: number, gone: ReadonlySet<FigureObject>) {
  const numbers: number[] = [];
  const seen = frameAt(figure, { step, seconds: Infinity })
    .filter(({ object }) => !gone.has(object))
    .map(({ visible, look, box, line }) => visible && look.opacity > 0 && [look, box, line]);
  const words = JSON.stringify(seen, (_, value: unknown) => {
    if (typeof value !== "number") return value;
    numbers.push(value);
    return 0;
  });
  return { words, numbers };
}

function timeOnceMoved({ step, seconds }: Moment): string | null {
  return step === 0 ? null : `${step - 1} ${roughly(seconds)}`;
}
