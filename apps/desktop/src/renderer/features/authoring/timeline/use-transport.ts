import type { Figure } from "@present/figure";

import { nudged, settled } from "../model/moments";
import { usePlayback } from "../model/use-playback";

export type Transport = ReturnType<typeof useTransport>;

export function useTransport({ stepLengths }: Figure) {
  const { moment, isPlaying, show, play } = usePlayback();
  const { seconds } = moment;
  const last = stepLengths.length - 1;
  const step = Math.min(moment.step, last);
  const length = stepLengths[step] ?? 0;
  const isAtRest = seconds === Infinity;

  const rest = (at = step) => show({ step: at, seconds: Infinity });

  const playFrom = (from: number) => play({ step: from, seconds: 0 }, stepLengths.slice(from));

  return {
    moment: { step, seconds },
    length,
    isPlaying,
    isAtRest,
    show,
    rest,
    turn: (by: number) => rest(Math.max(0, Math.min(last, step + by))),
    nudge: (by: 1 | -1) => show(nudged(stepLengths, { step, seconds }, by)),
    canPlay: stepLengths.some((each) => each > 0),
    playOrPause: () => {
      if (isPlaying) show(settled(stepLengths, { step, seconds }));
      else if (isAtRest) playFrom(step === last ? 0 : step);
      else play(moment, stepLengths.slice(step));
    },
    playStep: (at: number, lengths = stepLengths) =>
      play({ step: at, seconds: 0 }, lengths.slice(at, at + 1)),
    goToStart: () => show(settled(stepLengths, { step: 0, seconds: 0 })),
    goToEnd: () => rest(last),
  };
}
