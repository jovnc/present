import type { Moment, Stretch } from "@present/figure";

export type Section = { step: number; x: number; width: number; length: number };

export type Scale = { perSecond: number; sections: readonly Section[]; width: number };

export type Tick = { x: number; seconds: number; isMain: boolean };

export const TAIL = 112;
export const USUAL_ZOOM = 120;

const ZOOMS = { least: 12, most: 800 };
const LEAD = 8;
const REST = 34;
const NARROWEST = 104;
const REACH = 40;
const TICKS = [0.1, 0.5, 1, 5, 10];
const TICK_GAP = 9;
const LABEL_GAP = 44;
const MOST_TICKS = 600;

export function scaleOf(lengths: readonly number[], perSecond: number): Scale {
  const sections: Section[] = [];
  let x = 0;
  for (const [step, length] of lengths.entries()) {
    const width = Math.max(NARROWEST, LEAD + length * perSecond + REST);
    sections.push({ step, x, width, length });
    x += width;
  }
  return { perSecond, sections, width: x };
}

export function zoomed(perSecond: number, by: number): number {
  return Math.min(ZOOMS.most, Math.max(ZOOMS.least, perSecond * by));
}

export function xOf({ sections, perSecond, width }: Scale, { step, seconds }: Moment): number {
  const section = sections[step];
  return section ? section.x + LEAD + seconds * perSecond : width;
}

export function headAt(scale: Scale, { step, seconds }: Moment): number {
  const length = scale.sections[step]?.length ?? 0;
  return xOf(scale, { step, seconds: Math.min(seconds, length) });
}

export function spanOf(scale: Scale, { from, to }: Stretch): { left: number; width: number } {
  const left = from.seconds === 0 ? (scale.sections[from.step]?.x ?? 0) : xOf(scale, from);
  return { left, width: (to ? xOf(scale, to) : scale.width) - left };
}

export function momentAt(scale: Scale, x: number): Moment {
  const step = stepAt(scale, x);
  const seconds = Math.max(0, secondsAt(scale, step, x));
  return { step, seconds: seconds >= (scale.sections[step]?.length ?? 0) ? Infinity : seconds };
}

export function stepAt({ sections }: Scale, x: number, host?: number): number {
  const own = sections.find(({ step }) => step === host);
  if (own && x >= own.x - REACH && x < own.x + own.width) return own.step;
  return sections.findLast((section) => section.x <= x)?.step ?? 0;
}

export function secondsAt(scale: Scale, step: number, x: number): number {
  return (x - xOf(scale, { step, seconds: 0 })) / scale.perSecond;
}

export function ticksIn({ x, length }: Section, perSecond: number): Tick[] {
  if (length === 0) return [];
  const [small = 1, main = 1] = [TICK_GAP, LABEL_GAP].map((gap) =>
    TICKS.find((seconds) => seconds * perSecond >= gap && length / seconds <= MOST_TICKS),
  );
  const count = Math.floor(length / small + 0.001);
  return Array.from({ length: count + 1 }, (_, index) => {
    const seconds = Number((index * small).toFixed(1));
    const isMain = Math.abs(seconds / main - Math.round(seconds / main)) < 0.001;
    return { x: x + LEAD + seconds * perSecond, seconds, isMain };
  });
}

export function inHundredths(seconds: number): number {
  return Math.round(seconds * 100) / 100;
}

export function snapTime(
  seconds: number,
  marks: readonly number[],
  reach: number,
): { seconds: number; mark: number | null } {
  const [near] = marks
    .filter((mark) => Math.abs(mark - seconds) <= reach)
    .toSorted((one, other) => Math.abs(one - seconds) - Math.abs(other - seconds));
  if (near !== undefined) return { seconds: near, mark: near };
  return { seconds: Math.round(seconds * 10) / 10, mark: null };
}
