import type { Moment } from "@present/figure";

const PAUSE = 0.6;
const LONGEST_FRAME = 0.1;

export function playMoments(
  from: Moment,
  lengths: readonly number[],
  onMoment: (moment: Moment, isPlaying: boolean) => void,
): () => void {
  let { step, seconds } = from;
  let [length = 0, ...later] = lengths;
  let drawnAt: number | null = null;
  let request = 0;

  const tick = () => {
    const isOver = length === 0 || seconds >= length;
    if (isOver && later.length === 0) {
      onMoment({ step, seconds: Infinity }, false);
      return;
    }
    if (seconds >= length + PAUSE) {
      step += 1;
      seconds = 0;
      [length = 0, ...later] = later;
      tick();
      return;
    }
    onMoment({ step, seconds }, true);
    request = requestAnimationFrame((now) => {
      seconds += Math.min((now - (drawnAt ?? now)) / 1000, LONGEST_FRAME);
      drawnAt = now;
      tick();
    });
  };

  tick();
  return () => cancelAnimationFrame(request);
}
