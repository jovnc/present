import { entranceOf, frameAt, isShown, seenIn } from "../../animation/frame";
import type { PageMoves } from "../../language/pages";
import { FigureObject, type Moment } from "../../objects/object";
import type { Figure } from "../../run";
import { movesPagesAlike, NO_PAGE_MOVES } from "../program/pages";
import { isNear } from "../slide/moving/positions";
import { roughly } from "../slide/moving/score";
import { whenSeen } from "./seen";

type Written = { words: string; numbers: readonly number[] };

type Play = { effect: string; from: string | null; start: number };

type Start = Map<string, unknown>;

type Shown = { all: Written; starts: Start[]; next: Play[][] };

const CLOSE = 0.01;
const NO_STEP = -1;
const ENDS = new Set(["start", "end"]);

export function keepsOtherSteps(before: Figure, gone: number): (after: Figure) => boolean {
  const was = shownIn(before, gone, gone);
  const pageMoves = pageMovesWithout(before, gone);
  return (after) => {
    if (after.stepLengths.length !== before.stepLengths.length - 1) return false;
    if (!movesPagesAlike(after.pageMoves, pageMoves)) return false;
    const is = shownIn(after, NO_STEP, gone);
    return (
      isSame(was.all, is.all) &&
      was.starts.every((start, index) => startsAlike(start, is.starts[index])) &&
      keepsOrder(was.next, is.next)
    );
  };
}

function pageMovesWithout({ pageMoves }: Figure, step: number): PageMoves[] {
  const [gone = NO_PAGE_MOVES, next] = pageMoves.slice(step);
  if (!next) return pageMoves.slice(0, step);
  const camera = next.camera ?? (next.entering ? null : gone.camera);
  return pageMoves.toSpliced(step, 2, { entering: next.entering ?? gone.entering, camera });
}

function shownIn(figure: Figure, gone: number, next: number): Shown {
  const { objects, stepLengths, waits } = figure;
  const { besides } = whenSeen(figure);
  const shown = objects.filter((object) => besides(object, gone));
  const steps = [...stepLengths.keys()].filter((step) => step !== gone);
  const placeOf = (step: number) => steps.indexOf(step);
  const isNext = ({ step }: Moment) => step !== gone && placeOf(step) === next;
  const isElsewhere = (moment: Moment) => moment.step !== gone && !isNext(moment);

  const timings = steps.map((step, place) => [
    place === next ? null : stepLengths[step],
    waits.filter(([at]) => at === step).map(([, seconds]) => seconds),
  ]);
  const things = shown.map((object) => {
    const appears = appearsAt(object);
    return [
      object.shape,
      appears && isElsewhere(appears) && [placeOf(appears.step), appears.seconds],
      object.clips
        .filter(isElsewhere)
        .map(({ step, seconds, duration, change }) => [placeOf(step), seconds, duration, change]),
    ];
  });
  const looks = steps.map((step) => {
    const end = { step, seconds: Infinity };
    return seenIn(frameAt(figure, end)).filter(({ object }) => isShown(object, end));
  });
  const ids = new Map(shown.map((object, index) => [object, index]));
  return {
    all: write([timings, things, looks], ids),
    starts: shown.map((object) => startOf(object, gone, isNext)),
    next: shown.map((object) => playsOf(object, gone, isNext)),
  };
}

// A thing made in the deleted step can start from what was changed there, or at once in the next.
function startOf(
  { made, initial, clips }: FigureObject,
  gone: number,
  isNext: (at: Moment) => boolean,
): Start {
  const changed = clips
    .filter((clip) => clip.step === gone || (isNext(clip) && clip.duration === 0))
    .map(({ change }) => change.property);
  const isFree = (name: string) => made.step === gone && changed.some((each) => each === name);
  return new Map(Object.entries(initial).filter(([name]) => !isFree(name)));
}

function startsAlike(was: Start, is: Start | undefined): boolean {
  return [...was].every(([name, value]) => {
    const now = is?.get(name);
    return typeof value === "number" && typeof now === "number"
      ? isNear(value, now, CLOSE)
      : JSON.stringify(value) === JSON.stringify(now);
  });
}

function playsOf(object: FigureObject, gone: number, isNext: (at: Moment) => boolean): Play[] {
  const { clips, made } = object;
  const appears = appearsAt(object);
  const changed = clips.filter(({ step }) => step === gone).map(({ change }) => change.property);
  const plays = clips
    .filter((clip) => isNext(clip) && (clip.duration > 0 || made.step !== gone))
    .map(({ seconds, duration, change }) => {
      const isFree = made.step === gone || changed.includes(change.property) || !("from" in change);
      const effect = exactly([duration, { ...change, from: null }]);
      return { effect, from: isFree ? null : exactly(change.from), start: roughly(seconds) };
    });
  if (!appears || !isNext(appears)) return plays;
  return [{ effect: "appears", from: null, start: roughly(appears.seconds) }, ...plays];
}

function appearsAt(object: FigureObject): Moment | null {
  return entranceOf(object) === null ? object.made : null;
}

function write(shown: unknown, ids: ReadonlyMap<FigureObject, number>): Written {
  const numbers: number[] = [];
  const words = JSON.stringify(shown, (key, value: unknown) => {
    const id = value instanceof FigureObject ? ids.get(value) : undefined;
    if (id !== undefined) return `thing ${id}`;
    if (ENDS.has(key) || value instanceof FigureObject) return null;
    if (typeof value !== "number" && typeof value !== "bigint") return value;
    numbers.push(Number(value));
    return 0;
  });
  return { words, numbers };
}

function isSame(was: Written, is: Written): boolean {
  return (
    was.words === is.words &&
    was.numbers.every((each, index) => isNear(each, is.numbers[index] ?? Number.NaN, CLOSE))
  );
}

function keepsOrder(was: readonly Play[][], is: readonly Play[][]): boolean {
  const starts: [then: number, now: number][] = [];
  for (const [index, plays] of was.entries()) {
    // What the deleted step hands on can play first, so the last of each is the one from before.
    const left = (is[index] ?? []).toReversed().values();
    for (const { effect, from, start } of plays.toReversed()) {
      const same = left.find(
        (each) => each.effect === effect && (from === null || each.from === from),
      );
      if (!same) return false;
      starts.push([start, same.start]);
    }
  }
  return !starts.some(([then, now]) =>
    starts.some(([other, left]) => (then === other ? now !== left : then < other && now > left)),
  );
}

function exactly(setting: unknown): string {
  return JSON.stringify(setting, (_, value: unknown) =>
    typeof value === "number" ? roughly(value) : value,
  );
}
