import type { Moment } from "@present/figure";
import { useEffect, useRef, useState } from "react";

import { playMoments } from "./play-moments";

export function usePlayback() {
  const [moment, setMoment] = useState<Moment>({ step: 0, seconds: Infinity });
  const [isPlaying, setIsPlaying] = useState(false);
  const stop = useRef(() => {});

  useEffect(() => () => stop.current(), []);

  const show = (next: Moment) => {
    stop.current();
    setIsPlaying(false);
    setMoment(next);
  };

  const play = (from: Moment, lengths: readonly number[]) => {
    stop.current();
    stop.current = playMoments(from, lengths, (next, isMoving) => {
      setIsPlaying(isMoving);
      setMoment(next);
    });
  };

  return { moment, isPlaying, show, play };
}
