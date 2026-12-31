import type { Play, Track } from "@present/figure";

const ALMOST = 0.001;

export function lanesOf(plays: readonly Play[]): number[] {
  const latest: Play[] = [];
  return plays.map((play) => {
    const free = latest.findIndex(
      ({ step, end }) => step !== play.step || end <= play.start + ALMOST,
    );
    const lane = free === -1 ? latest.length : free;
    latest[lane] = play;
    return lane;
  });
}

export function stepShowing({ seen, plays }: Track, step: number): number {
  const isHere =
    plays.some((play) => play.step === step) ||
    seen.some(({ from, to }) => from.step <= step && (to === null || to.step > step));
  return isHere ? step : (seen[0]?.from.step ?? step);
}
