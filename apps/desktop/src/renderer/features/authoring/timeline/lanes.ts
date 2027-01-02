import type { Play } from "@present/figure";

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
