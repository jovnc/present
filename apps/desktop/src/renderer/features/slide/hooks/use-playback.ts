import type { Moment } from "@present/figure";
import { useEffect, useRef, useState } from "react";

import type { PageCue } from "../pages/hooks/use-step-motion";
import { playMoments } from "../play-moments";

export function usePlayback(start: Moment = { step: 0, seconds: Infinity }) {
  const [moment, setMoment] = useState(start);
  const [cue, setCue] = useState<PageCue>({ step: start.step, from: null });
  const [isPlaying, setIsPlaying] = useState(false);
  const stop = useRef(() => {});

  useEffect(() => () => stop.current(), []);

  const show = (next: Moment) => {
    stop.current();
    setIsPlaying(false);
    setMoment(next);
    setCue((now) => (now.step === next.step ? now : { step: next.step, from: null }));
  };

  const play = (from: Moment, lengths: readonly number[]) => {
    stop.current();
    let cued = from.seconds > 0 ? from.step : null;
    stop.current = playMoments(from, lengths, (next, isMoving) => {
      setIsPlaying(isMoving);
      setMoment(next);
      if (next.step === cued) return;
      cued = next.step;
      setCue({ step: next.step, from: next.step > 0 ? next.step - 1 : null });
    });
  };

  return { moment, cue, isPlaying, show, play };
}
