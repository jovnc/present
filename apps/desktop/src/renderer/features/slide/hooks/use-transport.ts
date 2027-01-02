import type { Figure, Moment } from "@present/figure";
import { useMemo } from "react";

import { nudged, settled } from "../moments";
import { usePlayback } from "./use-playback";

type StepOptions = { lengths?: readonly number[]; hold?: number };

export type Transport = ReturnType<typeof useTransport>;

export function useTransport(
  { stepLengths }: Figure,
  playLengths: readonly number[] = stepLengths,
  start?: Moment,
) {
  const { moment, cue, isPlaying, show, play } = usePlayback(start);
  const isHolding = moment.seconds < 0;
  const seconds = Math.max(0, moment.seconds);
  const last = stepLengths.length - 1;
  const step = Math.min(moment.step, last);
  const length = stepLengths[step] ?? 0;
  const isAtRest = seconds === Infinity;

  const rest = (at = step) => show({ step: at, seconds: Infinity });

  const playFrom = (from: number) => play({ step: from, seconds: 0 }, playLengths.slice(from));

  return {
    moment: { step, seconds },
    pageCue: useMemo(() => (cue.step > last ? { step: last, from: null } : cue), [cue, last]),
    length,
    playLengths,
    isPlaying,
    isHolding,
    isAtRest,
    show,
    rest,
    turn: (by: number) => rest(Math.max(0, Math.min(last, step + by))),
    nudge: (by: 1 | -1) => show(nudged(stepLengths, { step, seconds }, by)),
    canPlay: playLengths.some((each) => each > 0),
    playOrPause: () => {
      if (isPlaying) show(settled(stepLengths, { step, seconds }));
      else if (isAtRest) playFrom(step === last ? 0 : step);
      else play(moment, playLengths.slice(step));
    },
    playStep: (at: number, { lengths = playLengths, hold = 0 }: StepOptions = {}) =>
      play({ step: at, seconds: -hold }, lengths.slice(at, at + 1)),
    goToStart: () => show(settled(stepLengths, { step: 0, seconds: 0 })),
    goToEnd: () => rest(last),
  };
}
