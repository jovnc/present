import { isShown } from "../../animation/frame";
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
  return momentsOf(object).some((moment) => moment.step === step && isShown(object, moment));
}

function momentsOf(object: FigureObject): Moment[] {
  return [object, ...object.parts].flatMap(({ made, clips }) => [
    made,
    ...clips.flatMap((clip) => [clip, { ...clip, seconds: clip.seconds + clip.duration }]),
  ]);
}
