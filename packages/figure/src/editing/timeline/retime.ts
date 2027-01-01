import type { Clip } from "../../objects/object";
import type { Figure } from "../../run";
import { isSpan } from "../program/blocks";
import { edited } from "../program/edits";
import { isNear } from "../slide/moving/positions";
import { hasSameEffect, keepsTimes } from "../slide/moving/score";
import { carryPlay } from "./carry";
import { lineUpOf, type Part } from "./line-up";
import {
  type ChangedPlay,
  hasSameEffects,
  type Play,
  playLike,
  type Retimed,
  type Timing,
} from "./plays";
import { CLOSE_TIME, delayOf, timesFor } from "./times";
import { writeLineUp } from "./write-line-up";

export function retimer(figure: Figure, play: Play): (to: Timing) => Retimed | null {
  const placed = new Map<number, Retimed[]>([[play.step, [{ figure, play, isAlone: true }]]]);
  return (to) => {
    const starts = placed.get(to.step) ?? carryPlay(figure, play, to.step);
    placed.set(to.step, starts);
    for (const start of starts) {
      const next = retimed(start, to);
      if (next) return { ...next, isAlone: next.isAlone && start.isAlone };
    }
    return null;
  };
}

function retimed({ figure, play }: ChangedPlay, to: Timing): Retimed | null {
  const isStretched = isNear(to.start, play.start, CLOSE_TIME);
  const isMoved = (each: Play) => hasSameEffects(each, play);
  let first: Retimed | null = null;
  for (const next of waysTo(figure, play, to)) {
    if (!next || !hasSameEffect(figure, next)) continue;
    const after = playLike(next, { ...play, ...to }, isMoved);
    if (!after) continue;
    const isOther = ({ source }: Clip) => !isSpan(source, play.source);
    const isAlone = keepsTimes(figure.objects, next.objects, isOther);
    if (isStretched || isAlone) return { figure: next, play: after, isAlone };
    first ??= { figure: next, play: after, isAlone };
  }
  return first;
}

function* waysTo(figure: Figure, play: Play, to: Timing): Generator<Figure | null> {
  const { program } = figure;
  const length = play.end - play.start;
  const longer = to.end - to.start - length;
  const by = to.start - play.start;
  const delay = delayOf(program, play);
  if (delay !== null) {
    const durations = [play.duration + longer];
    if (play.count > 1 && !isNear(longer, 0))
      durations.push(play.duration * (1 + longer / (length || 1)));
    for (const duration of durations) {
      const times = timesFor(program, { ...play, duration }, delay + by);
      if (times) yield edited(figure, times);
    }
  }
  const lineUp = lineUpOf(figure, play.source, play.step);
  if (!lineUp) return;
  const all = lineUp.units.flatMap((unit) => unit.parts);
  const parts = all.map((part) => (hasPlay(part, play) ? moved(part, play, to) : part));
  const pushed = all.map((part) => (part.start >= play.start ? shifted(part, by) : part));
  for (const [each, isSorted] of [
    [parts, true],
    [parts, false],
    [pushed, false],
  ] as const) {
    const edit = writeLineUp(lineUp, each, isSorted);
    if (edit) yield edited(figure, [edit]);
  }
}

function hasPlay({ turns }: Part, { source }: Play): boolean {
  return turns.some((turn) => isSpan(turn.source, source));
}

function shifted(part: Part, by: number): Part {
  const turns = part.turns.map((turn) => ({ ...turn, start: turn.start + by, end: turn.end + by }));
  return { ...part, turns, start: part.start + by, end: part.end + by };
}

function moved(part: Part, play: Play, to: Timing): Part {
  if (!part.isFree) return shifted(part, to.start - play.start);
  const longer = to.end - to.start - (play.end - play.start);
  const turns = part.turns.map((turn) =>
    isSpan(turn.source, play.source)
      ? { ...turn, start: to.start, end: to.end, duration: turn.duration + longer }
      : turn,
  );
  return {
    ...part,
    turns,
    start: Math.min(...turns.map(({ start }) => start)),
    end: Math.max(...turns.map(({ end }) => end)),
  };
}
