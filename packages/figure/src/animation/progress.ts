import type { Clip, FigureObject, Moment } from "../objects/object";
import type { Change, Look } from "../objects/shape";

export type NumericProperty = {
  [Name in keyof Look]: Look[Name] extends number ? Name : never;
}[keyof Look];

export function hasReached({ step, seconds }: Moment, now: Moment): boolean {
  return step < now.step || (step === now.step && seconds <= now.seconds);
}

export function isHidden({ clips }: FigureObject, now: Moment): boolean {
  return clips.some((clip) => clip.change.property === "hidden" && hasReached(clip, now));
}

export function progressOf({ step, seconds, duration }: Clip, now: Moment): number {
  if (step < now.step || duration === 0) return 1;
  return Math.min(1, (now.seconds - seconds) / duration);
}

export function ease(progress: number): number {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (2 - 2 * progress) ** 3 / 2;
}

export function between(
  { from, to }: Extract<Change, { property: NumericProperty }>,
  progress: number,
): number {
  return progress === 1 ? to : from + (to - from) * ease(progress);
}

export function numberAt(
  { clips, initial }: FigureObject,
  property: NumericProperty,
  now: Moment,
): number {
  const clip = clips.findLast((each) => each.change.property === property && hasReached(each, now));
  return clip?.change.property === property
    ? between(clip.change, progressOf(clip, now))
    : initial[property];
}
