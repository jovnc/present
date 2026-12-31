import type { Moment } from "@present/figure";

export const SHORTEST = 0.1;
const NUDGE = 0.1;

export function settled(lengths: readonly number[], { step, seconds }: Moment): Moment {
  return { step, seconds: seconds >= (lengths[step] ?? 0) ? Infinity : seconds };
}

export function nudged(lengths: readonly number[], moment: Moment, by: 1 | -1): Moment {
  const { step, seconds } = moment;
  const now = Math.min(seconds, lengths[step] ?? 0);
  if (by > 0 && seconds === Infinity) {
    return step < lengths.length - 1 ? settled(lengths, { step: step + 1, seconds: 0 }) : moment;
  }
  if (by < 0 && now === 0) return step > 0 ? { step: step - 1, seconds: Infinity } : moment;
  const next = Math.max(0, Math.round((now + by * NUDGE) * 10) / 10);
  return settled(lengths, { step, seconds: next });
}

export function inHundredths(seconds: number): number {
  return Math.round(seconds * 100) / 100;
}
