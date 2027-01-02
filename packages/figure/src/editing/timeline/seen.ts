import { endsFollowed, isShown } from "../../animation/frame";
import { wholeOf } from "../../language/moving";
import type { FigureObject, Moment } from "../../objects/object";
import type { Figure } from "../../run";

export type Seen = {
  atEnd: (object: FigureObject, step: number) => boolean;
  besides: (object: FigureObject, step: number) => boolean;
  only: (object: FigureObject, step: number) => boolean;
};

export function whenSeen({ objects, stepLengths }: Figure): Seen {
  const steps = [...stepLengths.keys()];
  const ends = new Map(
    objects.map((object) => [
      object,
      steps.map((step) => isShown(object, { step, seconds: Infinity })),
    ]),
  );
  const atEnd = (object: FigureObject, step: number) => ends.get(object)?.[step] ?? false;
  const besides = (object: FigureObject, step: number) =>
    steps.some(
      (each) =>
        each !== step &&
        (atEnd(object, each) || (!atEnd(object, each - 1) && isDuring(object, each))),
    );
  const isOnly = (object: FigureObject, step: number) =>
    (object.made.step === step || isDuring(object, step)) && !besides(object, step);
  const only = (object: FigureObject, step: number) =>
    isOnly(wholeOf(object), step) || isOnly(object, step);
  return { atEnd, besides, only };
}

function isDuring(object: FigureObject, step: number): boolean {
  const times = momentsOf(object)
    .filter((moment) => moment.step === step)
    .map(({ seconds }) => seconds)
    .toSorted((one, other) => one - other);
  const between = times.slice(1).map((time, index) => (time + (times[index] ?? time)) / 2);
  return [...times, ...between].some((seconds) => isShown(object, { step, seconds }));
}

function momentsOf(object: FigureObject): Moment[] {
  const own = [object, ...object.parts].flatMap(({ made, clips }) => [
    made,
    ...clips.flatMap((clip) => [clip, { ...clip, seconds: clip.seconds + clip.duration }]),
  ]);
  return [...own, ...endsFollowed(object).flatMap(momentsOf)];
}
