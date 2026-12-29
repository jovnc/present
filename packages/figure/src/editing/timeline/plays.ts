import { endsFollowed, isShown } from "../../figure/frame";
import type { Clip, FigureObject, Moment } from "../../figure/object";
import { isHidden } from "../../figure/progress";
import { type AnimationName, isAnimation } from "../../language/catalogue";
import { wholeOf } from "../../language/moving";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { callAt } from "../program/calls";
import { unitsAround } from "../slide/units";

export type Play = {
  name: AnimationName;
  source: Span;
  step: number;
  start: number;
  end: number;
  objects: readonly FigureObject[];
  count: number;
};

export type Stretch = { from: Moment; to: Moment | null };

export type Track = {
  objects: readonly FigureObject[];
  plays: readonly Play[];
  seen: readonly Stretch[];
};

type Played = { object: FigureObject; clip: Clip };

const SAME_TIME = 0.001;

export function playsOf(figure: Figure): Play[] {
  const played = figure.objects.flatMap((object) =>
    object.clips.filter((clip) => !isHidden(object, clip)).map((clip) => ({ object, clip })),
  );
  const turns = [...Map.groupBy(played, ({ clip }) => clip.source).values()]
    .flatMap((each) => turnOf(figure, each) ?? [])
    .toSorted((one, other) => one.step - other.step || one.start - other.start);
  const bySource = Map.groupBy(turns, ({ source, step }) => `${source.from} ${source.to} ${step}`);
  return [...bySource.values()]
    .flatMap(joined)
    .toSorted((one, other) => one.step - other.step || one.start - other.start);
}

export function tracksOf(figure: Figure): Track[] {
  const plays = playsOf(figure);
  const left = new Set(figure.objects.filter(({ shape }) => !("chart" in shape)));
  const units: FigureObject[][] = [];
  for (const object of left) {
    const unit = (unitsAround(figure, object)[0] ?? [object]).filter((each) => left.has(each));
    units.push(unit);
    for (const each of unit) left.delete(each);
  }
  return units.map((objects) => ({
    objects,
    plays: plays.filter((play) => play.objects.some((object) => objects.includes(wholeOf(object)))),
    seen: seenOf(objects),
  }));
}

function turnOf({ program }: Figure, played: readonly Played[]): Play | null {
  const [first] = played;
  if (!first) return null;
  const { source, step } = first.clip;
  const member = callAt(program, source)?.firstChild?.getChild("PropertyName");
  const name = member ? program.source.slice(member.from, member.to) : "";
  if (!isAnimation(name)) return null;
  return {
    name,
    source,
    step,
    start: Math.min(...played.map(({ clip }) => clip.seconds)),
    end: Math.max(...played.map(({ clip }) => clip.seconds + clip.duration)),
    objects: animatedIn(new Set(played.map(({ object }) => object))),
    count: 1,
  };
}

function animatedIn(objects: ReadonlySet<FigureObject>): FigureObject[] {
  const animated = [...objects].map((object) => {
    const whole = wholeOf(object);
    return whole.parts.every((part) => objects.has(part)) ? whole : object;
  });
  return [...new Set(animated)];
}

function joined(turns: readonly Play[]): Play[] {
  const plays: Play[] = [];
  for (const turn of turns) {
    const last = plays.at(-1);
    if (!last || turn.start > last.end + SAME_TIME) {
      plays.push(turn);
      continue;
    }
    plays[plays.length - 1] = {
      ...last,
      end: Math.max(last.end, turn.end),
      objects: animatedIn(new Set([...last.objects, ...turn.objects])),
      count: last.count + 1,
    };
  }
  return plays;
}

function seenOf(objects: readonly FigureObject[]): Stretch[] {
  const stretches: Stretch[] = [];
  const moments = changesIn(objects);
  for (const [index, from] of moments.entries()) {
    const next = moments[index + 1];
    const seconds = next?.step === from.step ? (from.seconds + next.seconds) / 2 : Infinity;
    const last = stretches.at(-1);
    const isOn = last !== undefined && last.to === null;
    const isSeen = objects.some((object) => isShown(object, { step: from.step, seconds }));
    if (isSeen && !isOn) stretches.push({ from, to: null });
    if (!isSeen && isOn) last.to = from;
  }
  return stretches;
}

function changesIn(objects: readonly FigureObject[]): Moment[] {
  const watched = objects.flatMap((object) => [
    object,
    ...object.parts,
    ...endsFollowed(object).flatMap((end) => [end, ...end.parts]),
  ]);
  const moments = watched.flatMap(({ made, clips }) => [
    { step: made.step, seconds: made.seconds },
    ...clips.flatMap(({ step, seconds, duration }) => [
      { step, seconds },
      { step, seconds: seconds + duration },
    ]),
  ]);
  const distinct = new Map(moments.map((moment) => [`${moment.step} ${moment.seconds}`, moment]));
  return [...distinct.values()].toSorted(
    (one, other) => one.step - other.step || one.seconds - other.seconds,
  );
}
