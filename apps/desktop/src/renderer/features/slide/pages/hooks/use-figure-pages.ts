import type { Figure } from "@present/figure";
import { useMemo } from "react";

import { figureFrames } from "../figure-frames";
import { motionSeconds } from "../step-motion";

export function useFigurePages({ pageMoves, stepLengths }: Figure) {
  return useMemo(() => {
    const frames = figureFrames(pageMoves);
    const seconds = motionSeconds(frames);
    const playLengths = stepLengths.map((length, step) => Math.max(length, seconds[step] ?? 0));
    return { frames, playLengths };
  }, [pageMoves, stepLengths]);
}
