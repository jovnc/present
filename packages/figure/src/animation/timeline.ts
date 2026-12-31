import { fail, FigureErrorCode } from "../errors";
import type { FigureObject, Moment } from "../objects/object";
import type { Change, Look, PlannedChange } from "../objects/shape";
import type { Span } from "../syntax/tree";
import { hasReached, numberAt, progressOf } from "./progress";

export type Timing = { duration: number; delay: number };

type Group = { together: boolean; start: number; end: number; lag: number; count: number };

export type Timeline = {
  readonly stepLengths: number[];
  readonly stepStarts: Span[][];
  readonly waits: [step: number, seconds: number][];
  now: () => Moment & { order: number };
  isTogether: () => boolean;
  wait: (seconds: number, at: Span) => void;
  startStep: (lines: Span[]) => void;
  together: <Result>(lag: number, play: () => Result) => Result;
  play: (animated: Animated[], timing: Timing, source: Span) => void;
  jump: (animated: Animated, source: Span) => void;
};

export type Animated = { object: FigureObject; changes: PlannedChange[] };

export const LONGEST_STEP = 600;

export function createTimeline(calls: readonly { call: Span }[]): Timeline {
  const stepLengths = [0];
  const stepStarts: Span[][] = [];
  const waits: Timeline["waits"] = [];
  let current = sequence();
  let order = 0;

  const extend = (group: Group, end: number) => {
    group.end = Math.max(group.end, end);
    stepLengths[stepLengths.length - 1] = Math.max(stepLengths.at(-1) ?? 0, end);
  };
  const reach = (group: Group, end: number, at: Span) => {
    if (end > LONGEST_STEP) {
      fail(at, { code: FigureErrorCode.StepTooLong, minutes: LONGEST_STEP / 60 });
    }
    extend(group, end);
  };
  const add = ({ object, changes }: Animated, seconds: number, duration: number, source: Span) => {
    const start = { step: stepLengths.length - 1, seconds };
    const callers = calls.map(({ call }) => call);
    for (const planned of changes) {
      const change = begin(object, planned, start);
      object.clips.push({ ...start, order, duration, source, callers, change });
      order += 1;
      settle(object.look, change);
    }
  };
  const now = () => {
    const { together, start, end } = current;
    return { step: stepLengths.length - 1, seconds: together ? start : end, order };
  };

  return {
    stepLengths,
    stepStarts,
    waits,
    now,
    isTogether: () => current.together,
    wait: (seconds, at) => {
      waits.push([stepLengths.length - 1, seconds]);
      reach(current, current.end + seconds, at);
    },
    startStep: (lines) => {
      stepLengths.push(0);
      stepStarts.push(lines);
      current = sequence();
    },
    together: (lag, play) => {
      const outer = current;
      const start = nextStart(outer);
      const inner: Group = { together: true, start, end: start, lag, count: 0 };
      current = inner;
      const result = play();
      current = outer;
      outer.count += 1;
      extend(outer, inner.end);
      return result;
    },
    play: (animated, { duration, delay }, source) => {
      const seconds = nextStart(current) + delay;
      current.count += 1;
      for (const each of animated) add(each, seconds, duration, source);
      reach(current, seconds + duration, source);
    },
    jump: (animated, source) => add(animated, now().seconds, 0, source),
  };
}

function sequence(): Group {
  return { together: false, start: 0, end: 0, lag: 0, count: 0 };
}

function nextStart({ together, start, end, lag, count }: Group): number {
  return together ? start + lag * count : end;
}

function begin(object: FigureObject, planned: PlannedChange, start: Moment): Change {
  if (!("to" in planned) || "from" in planned) return planned;
  const { property } = planned;
  const last = object.clips.findLast(
    (clip) => clip.change.property === property && hasReached(clip, start),
  );
  const shown = last && progressOf(last, start) < 0.5 ? "from" : "to";
  const look = { ...object.initial };
  if (last && "from" in last.change) Object.assign(look, { [property]: last.change[shown] });
  if (planned.property === "color") return { ...planned, from: look.color };
  if (planned.property === "text") return { ...planned, from: look.text };
  if (planned.property === "lines") return { ...planned, from: look.lines };
  return { ...planned, from: numberAt(object, planned.property, start) };
}

function settle(look: Look, change: Change) {
  if (change.property !== "pulse" && change.property !== "hop") {
    Object.assign(look, { [change.property]: change.to });
  }
}
