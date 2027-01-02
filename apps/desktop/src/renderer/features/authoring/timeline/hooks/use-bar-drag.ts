import { type Figure, type Play, type Retimed, retimer, type Timing } from "@present/figure";
import { useRef, useState } from "react";

import { SHORTEST } from "../../model/seconds";
import { type Scale, secondsAt, snapTime, stepAt } from "../scale";

export enum Grip {
  Start = "start",
  Whole = "whole",
  End = "end",
}

type Held = {
  figure: Figure;
  play: Play;
  grip: Grip;
  retime: (to: Timing) => Retimed | null;
  x: number;
  offset: number;
  timing: Timing;
  retimed: Retimed | null;
  hasMoved: boolean;
};

type Shown = {
  retimed: Retimed | null;
  timing: Timing;
  mark: number | null;
  lengths: readonly number[];
};

type BarDragOptions = {
  figure: Figure;
  marksIn: (step: number) => readonly number[];
  onRefuse: (isRefused: boolean) => void;
  onFinish: (retimed: Retimed) => void;
};

const CLICK_DISTANCE = 3;
const REACH = 6;

export function useBarDrag({ figure, marksIn, onRefuse, onFinish }: BarDragOptions) {
  const [shown, setShown] = useState<Shown | null>(null);
  const held = useRef<Held | null>(null);

  const start = (play: Play, grip: Grip, scale: Scale, x: number) => {
    const { step, start: from, end } = play;
    const offset = secondsAt(scale, step, x) - (grip === Grip.End ? end : from);
    const timing = { step, start: from, end };
    const retime = retimer(figure, play);
    const fresh = { timing, retimed: null, hasMoved: false };
    held.current = { figure, play, grip, retime, x, offset, ...fresh };
  };

  const drop = () => {
    held.current = null;
    setShown(null);
  };

  const cancel = () => {
    drop();
    onRefuse(false);
  };

  const move = (scale: Scale, x: number) => {
    const drag = held.current;
    if (!drag) return;
    if (drag.figure !== figure) {
      cancel();
      return;
    }
    drag.hasMoved ||= Math.abs(x - drag.x) > CLICK_DISTANCE;
    if (!drag.hasMoved) return;
    const { timing, mark } = timingAt(drag, scale, x, marksIn);
    if (shown && isSameTiming(timing, drag.timing)) return;
    drag.timing = timing;
    const isBack = isSameTiming(timing, drag.play);
    const retimed = isBack ? { figure, play: drag.play, isAlone: true } : drag.retime(timing);
    drag.retimed = retimed;
    onRefuse(retimed === null);
    setShown((before) => ({
      retimed,
      timing,
      mark,
      lengths: figure.stepLengths.map((length, step, { length: count }) => {
        const canGrow = drag.grip !== Grip.Whole || step === count - 1;
        const longer = canGrow ? (retimed?.figure.stepLengths[step] ?? 0) : 0;
        return Math.max(length, longer, before?.lengths[step] ?? 0);
      }),
    }));
  };

  const release = () => {
    const drag = held.current;
    drop();
    if (!drag?.retimed || drag.figure !== figure) return;
    if (!isSameTiming(drag.timing, drag.play)) onFinish(drag.retimed);
  };

  return { shown, start, move, release, cancel };
}

function timingAt(
  { play, grip, offset, timing }: Held,
  scale: Scale,
  x: number,
  marksIn: BarDragOptions["marksIn"],
): { timing: Timing; mark: number | null } {
  const reach = REACH / scale.perSecond;
  if (grip === Grip.Whole) {
    const step = stepAt(scale, x, timing.step);
    const length = play.end - play.start;
    const wanted = Math.max(0, secondsAt(scale, step, x) - offset);
    const { start, mark } = snapStart(wanted, length, marksIn(step), reach);
    return { timing: { step, start, end: start + length }, mark };
  }
  const { step, start, end } = play;
  const { seconds, mark } = snapTime(secondsAt(scale, step, x) - offset, marksIn(step), reach);
  const to =
    grip === Grip.End
      ? { step, start, end: Math.max(start + SHORTEST, seconds) }
      : { step, start: Math.max(0, Math.min(end - SHORTEST, seconds)), end };
  return { timing: to, mark: mark === to[grip] ? mark : null };
}

function snapStart(wanted: number, length: number, marks: readonly number[], reach: number) {
  const front = snapTime(wanted, marks, reach);
  const back = snapTime(wanted + length, marks, reach);
  const isBackNearer =
    back.mark !== null &&
    back.mark >= length &&
    (front.mark === null || Math.abs(back.mark - length - wanted) < Math.abs(front.mark - wanted));
  return isBackNearer
    ? { start: back.seconds - length, mark: back.mark }
    : { start: front.seconds, mark: front.mark };
}

function isSameTiming(one: Timing, other: Timing): boolean {
  return one.step === other.step && one.start === other.start && one.end === other.end;
}
