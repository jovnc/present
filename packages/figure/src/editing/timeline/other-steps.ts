import { entranceOf, frameAt, isShown, seenIn } from "../../animation/frame";
import type { PageMoves } from "../../language/pages";
import type { Clip, FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import { movesPagesAlike, NO_PAGE_MOVES } from "../program/pages";
import { isNear } from "../slide/moving/positions";
import { roughly } from "../slide/moving/score";
import { whenSeen } from "./seen";

type Look = { words: string; numbers: readonly number[] };

type Acting = { step: number; isNext: boolean };

const CLOSE = 0.01;
const NO_STEP = -1;

export function keepsOtherSteps(before: Figure, gone: number): (after: Figure) => boolean {
  const steps = stepsOf(before)
    .filter((step) => step !== gone)
    .map((step) => ({ step, isNext: step === gone + 1 }));
  const times = timesOf(before, steps);
  const pageMoves = pageMovesWithout(before, gone);
  const seen = whenSeen(before);
  const plays = playsOf(
    before.objects.filter((object) => seen.besides(object, gone)),
    steps,
  );
  const looks = steps.map(({ step }) => lookAt(before, step));

  return (after) => {
    const now = stepsOf(after).map((step) => ({ step, isNext: step === gone }));
    return (
      now.length === steps.length &&
      timesOf(after, now) === times &&
      movesPagesAlike(after.pageMoves, pageMoves) &&
      areAlike(plays, playsOf(seenAnywhere(after), now)) &&
      now.every(({ step }) => looksAlike(looks[step], lookAt(after, step)))
    );
  };
}

function pageMovesWithout({ pageMoves }: Figure, step: number): PageMoves[] {
  const [gone = NO_PAGE_MOVES, next] = pageMoves.slice(step);
  if (!next) return pageMoves.slice(0, step);
  const camera = next.camera ?? (next.entering ? null : gone.camera);
  return pageMoves.toSpliced(step, 2, { entering: next.entering ?? gone.entering, camera });
}

function stepsOf({ stepLengths }: Figure): number[] {
  return [...stepLengths.keys()];
}

function timesOf({ stepLengths, waits }: Figure, steps: readonly Acting[]): string {
  return JSON.stringify(
    steps.map(({ step, isNext }) => [
      isNext ? null : roughly(stepLengths[step] ?? 0),
      waits.filter(([at]) => at === step).map(([, seconds]) => seconds),
    ]),
  );
}

function seenAnywhere(figure: Figure): FigureObject[] {
  const { besides } = whenSeen(figure);
  return figure.objects.filter((object) => besides(object, NO_STEP));
}

type Plays = { times: string; next: string[] };

function playsOf(objects: readonly FigureObject[], steps: readonly Acting[]): Plays[] {
  const nextStep = steps.find(({ isNext }) => isNext)?.step;
  return objects
    .filter(({ parts }) => parts.length === 0)
    .map((object) => {
      const { made, clips } = object;
      const appears = entranceOf(object) === null ? made : null;
      const times = steps.map(({ step, isNext }) =>
        isNext
          ? []
          : [
              appears?.step === step && roughly(appears.seconds),
              ...clips
                .filter((clip) => clip.step === step)
                .map((clip) => [roughly(clip.seconds), effectOf(clip)]),
            ],
      );
      const next = clips.filter(({ step, duration }) => step === nextStep && duration > 0);
      return { times: JSON.stringify(times), next: next.map(effectOf) };
    });
}

function areAlike(before: readonly Plays[], after: readonly Plays[]): boolean {
  return (
    before.length === after.length &&
    before.every(({ times, next }, index) => {
      const now = after[index];
      if (now?.times !== times) return false;
      const left = now.next.values();
      return next.every((effect) => left.some((each) => each === effect));
    })
  );
}

function effectOf({ duration, change }: Clip): string {
  return JSON.stringify([roughly(duration), change], (key, value: unknown) => {
    if (key === "from") return undefined;
    return typeof value === "number" ? roughly(value) : value;
  });
}

function lookAt(figure: Figure, step: number): Look {
  const numbers: number[] = [];
  const end = { step, seconds: Infinity };
  const seen = seenIn(frameAt(figure, end))
    .filter(({ object }) => isShown(object, end))
    .map(({ object, look, box, line }) => [object.shape.kind, look, box, line]);
  const words = JSON.stringify(seen, (_, value: unknown) => {
    if (typeof value !== "number") return value;
    numbers.push(value);
    return 0;
  });
  return { words, numbers };
}

function looksAlike(before: Look | undefined, { words, numbers }: Look): boolean {
  return (
    before?.words === words &&
    before.numbers.every((each, index) => isNear(each, numbers[index] ?? Number.NaN, CLOSE))
  );
}
