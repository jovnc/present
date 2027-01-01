import type { Moment } from "@present/figure";
import { useEffect, useRef, useState } from "react";

const PAUSE = 0.6;

export function usePlayback() {
  const [moment, setMoment] = useState<Moment>({ step: 0, seconds: Infinity });
  const [isPlaying, setIsPlaying] = useState(false);
  const request = useRef(0);

  useEffect(() => () => cancelAnimationFrame(request.current), []);

  const show = (next: Moment) => {
    cancelAnimationFrame(request.current);
    setIsPlaying(false);
    setMoment(next);
  };

  const play = (from: Moment, [length = 0, ...later]: readonly number[]) => {
    cancelAnimationFrame(request.current);
    const { step } = from;
    const start = performance.now() - from.seconds * 1000;
    const tick = () => {
      const seconds = (performance.now() - start) / 1000;
      if (seconds >= length && later.length === 0) show({ step, seconds: Infinity });
      else if (seconds >= length + PAUSE) play({ step: step + 1, seconds: 0 }, later);
      else {
        setMoment({ step, seconds });
        request.current = requestAnimationFrame(tick);
      }
    };
    setIsPlaying(true);
    tick();
  };

  return { moment, isPlaying, show, play };
}
