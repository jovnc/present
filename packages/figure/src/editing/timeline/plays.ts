import { endsFollowed, isShown } from "../../animation/frame";
import { isHidden } from "../../animation/progress";
import { type AnimationName, isAnimation } from "../../language/animations";
import { wholeOf } from "../../language/moving";
import type { Clip, FigureObject, Moment } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { callAt } from "../program/calls";
import { isNear, serialize } from "../slide/moving/positions";
import { askedBy, playerOf } from "../slide/moving/score";
import { haveSame, unitsAround } from "../slide/moving/units";
import { CLOSE_TIME, SAME_TIME } from "./times";

export type Timing = { step: number; start: number; end: number };

export type Play = Timing & {
  name: AnimationName;
  source: Span;
  duration: number;
  objects: readonly FigureObject[];
  count: number;
  order: number;
  effects: readonly string[];
};

export type ChangedPlay = { figure: Figure; play: Play };

export type Retimed = ChangedPlay & { isAlone: boolean };

export type Stretch = { from: Moment; to: Moment | null };

export type Track = {
  objects: readonly FigureObject[];
  plays: readonly Play[];
  seen: readonly Stretch[];
  isShared: boolean;
};

type Row = { units: FigureObject[][]; here: readonly Play[]; stays: boolean };

type Played = { object: FigureObject; clip: Clip };

export function turnsOf(
  figure: Figure,
  isWanted: (object: FigureObject, clip: Clip) => boolean = () => true,
): Play[] {
  const played = figure.objects.flatMap((object) =>
    object.clips.filter((clip) => isWanted(object, clip)).map((clip) => ({ object, clip })),
  );
  return [...Map.groupBy(played, ({ clip }) => clip.source).values()]
    .flatMap((each) => turnOf(figure, each) ?? [])
    .toSorted((one, other) => one.step - other.step || one.start - other.start);
}

export function playsOf(figure: Figure): Play[] {
  const turns = turnsOf(figure, (object, clip) => !isHidden(object, clip));
  const bySource = Map.groupBy(turns, ({ source, step }) => `${source.from} ${source.to} ${step}`);
  return [...bySource.values()]
    .flatMap(joined)
    .toSorted((one, other) => one.step - other.step || one.start - other.start);
}

export function playLike(
  figure: Figure,
  wanted: Play,
  isWanted: (play: Play) => boolean = () => true,
): Play | null {
  const offBy = ({ source }: Play) => Math.abs(source.from - wanted.source.from);
  const rankOf = (play: Play) => (offBy(play) === 0 ? 0 : hasSameEffects(play, wanted) ? 1 : 2);
  const [likest] = playsOf(figure)
    .filter((play) => isAlike(play, wanted) && isWanted(play))
    .toSorted((one, other) => rankOf(one) - rankOf(other) || offBy(one) - offBy(other));
  return likest ?? null;
}

export function playNear(figure: Figure, wanted: Play): Play | null {
  const [nearest] = playsOf(figure)
    .filter((play) => isSameAction(play, wanted))
    .toSorted((one, other) => apart(one, wanted) - apart(other, wanted));
  return playLike(figure, wanted) ?? nearest ?? null;
}

export function hasSameEffects(one: Play, other: Play): boolean {
  return JSON.stringify(one.effects) === JSON.stringify(other.effects);
}

function isAlike(one: Play, other: Play): boolean {
  return (
    isSameAction(one, other) &&
    isNear(one.start, other.start, CLOSE_TIME) &&
    isNear(one.end, other.end, CLOSE_TIME)
  );
}

function isSameAction(one: Play, other: Play): boolean {
  const idsOf = ({ objects }: Play) => objects.map(({ id }) => id).join();
  return one.name === other.name && one.step === other.step && idsOf(one) === idsOf(other);
}

function apart(one: Play, other: Play): number {
  return Math.abs(one.start - other.start) + Math.abs(one.end - other.end);
}

export function tracksOf(figure: Figure, step: number, shown = figure): Track[] {
  const plays = playsOf(figure);
  const rows: Row[] = [];
  for (const unit of unitsOf(figure)) {
    if (!isInStep(unit, step)) continue;
    const here = playsOn(unit, plays).filter((play) => play.step === step);
    const stays = isLeftOn(unit, step);
    const row = rows.find((each) => here.length > 0 && haveSame(each.here, here));
    row?.units.push(unit);
    if (row) row.stays ||= stays;
    else rows.push({ units: [unit], here, stays });
  }
  const shownPlays = shown === figure ? plays : playsOf(shown);
  return [...rows.filter(({ stays }) => stays), ...rows.filter(({ stays }) => !stays)].map(
    ({ units }) => {
      const now = units.map((unit) => unit.flatMap(({ id }) => shown.objects[id] ?? []));
      const objects = now.flat();
      return {
        objects,
        plays: now.reduce((shared, unit) => playsOn(unit, shared), shownPlays),
        seen: seenOf(objects),
        isShared: units.length > 1,
      };
    },
  );
}

export function isInStep(objects: readonly FigureObject[], step: number): boolean {
  if (isLeftOn(objects, step)) return true;
  const isAnimated = ({ clips }: FigureObject) =>
    clips.some((clip) => clip.step === step && clip.change.property !== "hidden");
  if (objects.some((object) => [object, ...object.parts].some(isAnimated))) return true;
  const seen = seenOf(objects);
  if (seen.length === 0) return objects.some(({ made }) => made.step === step);
  return seen.some(({ to }) => to?.step === step && to.seconds > 0);
}

function isLeftOn(objects: readonly FigureObject[], step: number): boolean {
  return objects.some((object) => isShown(object, { step, seconds: Infinity }));
}

function unitsOf(figure: Figure): FigureObject[][] {
  const left = new Set(figure.objects.filter(({ shape }) => !("chart" in shape)));
  const units: FigureObject[][] = [];
  for (const object of left) {
    const unit = (unitsAround(figure, object)[0] ?? [object]).filter((each) => left.has(each));
    units.push(unit);
    for (const each of unit) left.delete(each);
  }
  return units;
}

function playsOn(unit: readonly FigureObject[], plays: readonly Play[]): Play[] {
  return plays.filter((play) => play.objects.some((object) => unit.includes(wholeOf(object))));
}

function turnOf({ program }: Figure, played: readonly Played[]): Play | null {
  const [first] = played;
  if (!first) return null;
  const { source, step, duration, order } = first.clip;
  const member = callAt(program, source)?.firstChild?.getChild("PropertyName");
  const name = member ? program.source.slice(member.from, member.to) : "";
  if (!isAnimation(name)) return null;
  const inTurn = played
    .map(({ object, clip }) => ({ seconds: clip.seconds, effect: effectOf(object, clip) }))
    .toSorted(
      (one, other) => one.seconds - other.seconds || one.effect.localeCompare(other.effect),
    );
  return {
    name,
    source,
    step,
    duration,
    start: Math.min(...played.map(({ clip }) => clip.seconds)),
    end: Math.max(...played.map(({ clip }) => clip.seconds + clip.duration)),
    objects: animatedIn(new Set(played.map(({ object }) => object))),
    count: 1,
    order,
    effects: [[...new Set(inTurn.map(({ effect }) => effect))].join(" ")],
  };
}

function effectOf(object: FigureObject, clip: Clip): string {
  const { change } = clip;
  const isPlace = !("to" in change) || typeof change.to === "number";
  const effect = isPlace ? askedBy(object, clip) : change.to;
  const settings = change.property === "pulse" ? change.color : effect;
  return `${playerOf(object)} ${serialize(settings)}`;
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
      effects: [...last.effects, ...turn.effects],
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
