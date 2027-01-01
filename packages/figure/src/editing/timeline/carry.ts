import { animationNamed } from "../../language/animations";
import type { Clip, FigureObject, Making } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { isMadeIn, isWithin } from "../program/blocks";
import { callAt } from "../program/calls";
import { edited, linesWithout } from "../program/edits";
import { makerOf } from "../program/names";
import { type Addition, additionsIn, onlyInStep, spotsInStep } from "../slide/adding/insert";
import { coversAnew } from "../slide/moving/covers";
import { isNear } from "../slide/moving/positions";
import {
  areAlike,
  enters,
  keepsLengths,
  keepsTimes,
  regroups,
  rolesOf,
  roughly,
  turnsIn,
} from "../slide/moving/score";
import { animateWith } from "../slide/steps/animations";
import { type Play, playsOf, type Retimed } from "./plays";
import { cutPlay, isPartOf } from "./remove";
import { delayOf, settingsOf } from "./times";

type Ready = { figure: Figure; twins: readonly FigureObject[] };

type Moved = Addition & Ready;

export function carryPlay(figure: Figure, play: Play, step: number): Retimed[] {
  const { program, objects } = figure;
  const owner = callAt(program, play.source)?.firstChild?.firstChild;
  const around = program.statements.find((statement) => isWithin(play.source, statement));
  const left = cutPlay(figure, play);
  if (!owner || !around || !left) return [];
  const textOf = ({ from, to }: Span) => program.source.slice(from, to);
  const settings = settingsOf(program, play);
  settings.delete("delay");
  const given = [...settings.values()].map(textOf).join(", ");

  const isMoved = isPartOf(play);
  const roles = rolesWith(objects, play, isMoved);
  const touched = new Set([play.step, step]);
  const carriedIn = ({ figure: next, added, twins }: Moved): Retimed | null => {
    const isAdded = ({ source }: Pick<Clip, "source">) => isWithin(source, added);
    const [carried, ...more] = playsOf(next).filter(isAdded);
    if (carried?.step !== step || more.length > 0) return null;
    const isRight =
      twins.length === next.objects.length &&
      twins.every((twin, index) => isMadeAlike(objects[index], twin)) &&
      keepsLengths(figure, next, touched) &&
      figure.waits.join() === next.waits.join() &&
      areAlike(roles, rolesWith(twins, carried, isAdded)) &&
      !regroups([figure, objects], [next, twins]) &&
      !coversAnew(next, twins);
    const isAlone = isRight && keepsTimes(objects, twins, (clip) => !isMoved(clip));
    return isRight ? { figure: next, play: carried, isAlone } : null;
  };

  const written = (ready: Ready): Moved[] => {
    const line = `${textOf(owner)}.${play.name}(${given})`;
    return withTwins(ready, [...additionsIn(ready.figure, step, line)]);
  };
  const named = (ready: Ready): Moved[] => {
    const moving = play.objects.flatMap(({ id }) => ready.twins[id] ?? []);
    const addition = animateWith(ready.figure, moving, play.name, step, () => given);
    return withTwins(ready, addition ? [addition] : []);
  };
  const withMaker = (): Ready[] => {
    if (step > play.step || !animationNamed(play.name).isEntrance) return [];
    const moving = play.objects.flatMap(({ id }) => left.objects[id] ?? []);
    const [maker, ...others] = new Set(moving.map((object) => makerOf(left, object)));
    if (!maker || others.length > 0) return [];
    return moved(left, maker, step).filter(
      ({ figure: ready, twins }) => twins.length === ready.objects.length,
    );
  };

  const ways = function* () {
    const alone = { figure: left, twins: left.objects };
    yield written(alone);
    yield named(alone);
    yield moved(figure, around, step);
    for (const ready of withMaker()) yield [...written(ready), ...named(ready)];
  };

  const apart: Retimed[] = [];
  const pushing: Retimed[] = [];
  for (const way of ways()) {
    for (const each of way) {
      const carried = carriedIn(each);
      if (!carried) continue;
      const isApart = carried.isAlone || keepsTimes(left.objects, each.twins);
      (isApart ? apart : pushing).push(carried);
    }
    if (apart.some(hasPlainDelay)) break;
  }
  return [...apart, ...pushing];
}

function hasPlainDelay({ figure: { program }, play }: Retimed): boolean {
  return delayOf(program, play) !== null;
}

function withTwins({ twins }: Ready, additions: readonly Addition[]): Moved[] {
  return additions.map((each) => ({
    ...each,
    twins: twins.flatMap(({ id }) => each.figure.objects[id] ?? []),
  }));
}

function moved(figure: Figure, line: Span, step: number): Moved[] {
  const { source } = figure.program;
  const cuts = linesWithout(source, [line]);
  const whole = cuts.map(({ from, to }) => source.slice(from, to)).join("");
  const texts = [...onlyInStep(figure, step, whole.trim())];
  return texts
    .flatMap((text) => spotsInStep(figure, step, text))
    .flatMap((spot) => {
      const next = edited(figure, [spot, ...cuts]);
      if (!next) return [];
      const above = cuts.filter(({ to }) => to <= spot.from);
      const from = above.reduce((at, cut) => at - (cut.to - cut.from), spot.from);
      const added = { from, to: from + spot.insert.length };
      return [{ figure: next, added, twins: paired(figure.objects, line, next.objects, added) }];
    });
}

function paired(
  objects: readonly FigureObject[],
  line: Span,
  after: readonly FigureObject[],
  added: Span,
): FigureObject[] {
  const { made = [], kept = [] } = Object.groupBy(after, (each) =>
    isMadeIn(added)(each) ? "made" : "kept",
  );
  return objects.flatMap((each) => (isMadeIn(line)(each) ? made : kept).shift() ?? []);
}

function rolesWith(
  objects: readonly FigureObject[],
  { start }: Play,
  isMoved: (clip: Clip) => boolean,
): string[] {
  const isMovedClip = (moment: Clip | Making) => "change" in moment && isMoved(moment);
  return [
    ...rolesOf(objects, {
      momentOf: (moment) => [isMovedClip(moment) ? -1 : moment.step],
      madeIn: () => 0,
    }),
    ...turnsIn(objects, (moment) =>
      isMovedClip(moment) ? String(roughly(moment.seconds - start)) : null,
    ),
  ];
}

function isMadeAlike(was: FigureObject | undefined, is: FigureObject): boolean {
  if (!was) return false;
  const [then, now] = [was.initial, is.initial];
  const isInPlace = isNear(then.x, now.x, 0.1) && isNear(then.y, now.y, 0.1);
  return was.made.step === is.made.step || (enters(was) && enters(is) && isInPlace);
}
