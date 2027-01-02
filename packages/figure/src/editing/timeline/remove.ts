import type { Clip } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { isSpan, spotOf } from "../program/blocks";
import { createCutter } from "../program/cut";
import { edited } from "../program/edits";
import { type Round, roundsOf, testFor } from "../program/repeats";
import { playsAlike } from "../slide/moving/score";
import { dropCalls, unless } from "./cut-step";
import { type Play, type Timing, turnsOf } from "./plays";
import { SAME_TIME } from "./times";

export { removeStep } from "./remove-step";

export function removePlay(figure: Figure, play: Play): Figure | null {
  const removed = cutPlay(figure, play);
  return removed && playsAlike(figure, removed, new Set(), isPartOf(play)) ? removed : null;
}

export function cutPlay(figure: Figure, play: Play): Figure | null {
  const { source, step } = play;
  const turns = turnsOf(figure).filter((turn) => isSpan(turn.source, source));
  const gone = turns.filter((turn) => isDuring(turn, play));
  if (gone.length < turns.length) return skipRounds(figure, source, gone);
  const cutter = createCutter(figure, { step, seconds: 0 });
  return dropCalls(figure, cutter, [source]) ? edited(figure, cutter.edits()) : null;
}

export function isPartOf(play: Play): (clip: Clip) => boolean {
  return (clip) => isSpan(clip.source, play.source) && isDuring(startAndEnd(clip), play);
}

function isDuring({ step, start, end }: Timing, play: Timing): boolean {
  return step === play.step && start >= play.start - SAME_TIME && end <= play.end + SAME_TIME;
}

function startAndEnd({ step, seconds, duration }: Clip): Timing {
  return { step, start: seconds, end: seconds + duration };
}

function skipRounds(figure: Figure, source: Span, gone: readonly Play[]): Figure | null {
  const { program } = figure;
  const spot = spotOf(program, source);
  const statement = spot?.block[spot.index];
  if (!statement) return null;
  const rounds = roundsOf(figure, statement);
  const isSkipped = ({ order }: Round, index: number) => {
    const next = rounds[index + 1]?.order ?? Infinity;
    return gone.some((turn) => order <= turn.order && turn.order < next);
  };
  const test = testFor(rounds, isSkipped);
  if (!test) return null;
  return edited(figure, [unless(figure, statement, test)]);
}
