import type { SyntaxNode } from "@lezer/common";

import { GROUP } from "../../language/functions";
import { wholeOf } from "../../language/moving";
import { ENTRANCES } from "../../objects/effects";
import type { Clip, FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import type { Span } from "../../syntax/tree";
import { isSpan, isWithin } from "../program/blocks";
import { argumentsOf, callAt } from "../program/calls";
import { targetsFor, widestTargets } from "../program/names";
import type { Seen } from "./seen";

type Played = { object: FigureObject; clip: Clip };

export enum Need {
  Gone,
  None,
  Lasts,
  Enters,
}

export type Doing = { call: Span; chain: readonly Span[]; need: Need };

const HOLDERS = ["ArrayExpression", "VariableName"];

export function doingsIn(
  figure: Figure,
  seen: Seen,
  gone: ReadonlySet<FigureObject>,
  step: number,
): Doing[] {
  const kept = figure.objects.filter((object) => !gone.has(object));
  const all = playedBy(figure.objects);
  const isLoose = ({ object, clip }: Played) => {
    if (gone.has(object)) return true;
    if (seen.besides(object, step)) return clip.step === step;
    return clip !== hidingOf(object) && (clip.step === step || clip.step === step + 1);
  };
  const isAlone = (call: Span) =>
    all.filter(isPlayedBy(call)).every(isLoose) &&
    ![...kept.map(({ made }) => made.lines), ...figure.stepStarts].some((lines) =>
      lines.slice(0, -1).some((line) => isWithin(call, line)),
    );
  const doings = new Map<string, Doing>();
  for (const each of all.filter(isLoose)) {
    const chain = chainOf(each.clip);
    const call = chain.find(isAlone);
    if (!call) continue;
    const key = `${call.from} ${call.to}`;
    const before = doings.get(key);
    const need = needFor(each, seen, step);
    doings.set(key, {
      call,
      chain: [...(before?.chain ?? []), ...chain.slice(chain.indexOf(call))],
      need: before && before.need > need ? before.need : need,
    });
  }
  return [...doings.values()];
}

export function leavingIn(figure: Figure, seen: Seen, step: number): string[] {
  const leaving = figure.objects.filter(
    (object) =>
      wholeOf(object) === object &&
      seen.atEnd(object, step - 1) &&
      !seen.atEnd(object, step) &&
      !seen.atEnd(object, step + 1) &&
      playedBy([object, ...object.parts]).some(({ clip }) => clip.step === step && hides(clip)),
  );
  if (leaving.length === 0) return [];
  const targetsOf = targetsFor(figure, step - 1);
  const ids = new Set(leaving.map(({ id }) => id));
  const targets = widestTargets(ids, (id) => {
    const object = figure.objects[id];
    return object ? targetsOf(object).flat() : [];
  });
  return targets?.map(({ path }) => path) ?? [];
}

export function listsClearedIn({ program, objects }: Figure, step: number): SyntaxNode[] {
  const all = playedBy(objects);
  const calls = all.flatMap(({ clip }) => {
    if (clip.step !== step || !hides(clip)) return [];
    const call = chainOf(clip).findLast((span) =>
      all.filter(isPlayedBy(span)).every((each) => each.clip.step === step),
    );
    return call ? [call] : [];
  });
  const distinct = calls.filter(
    (call, index) => calls.findIndex((one) => isSpan(one, call)) === index,
  );
  return distinct.flatMap((span) => {
    const call = callAt(program, span);
    const owner = call?.firstChild?.firstChild;
    const isGroup =
      owner?.name === "CallExpression" &&
      owner.firstChild !== null &&
      program.source.slice(owner.firstChild.from, owner.firstChild.to) === GROUP;
    if (isGroup) return owner.getChild("ArgList") ?? [];
    if (!call || owner) return [];
    const given = argumentsOf(program, call).map(({ value }) => value);
    return HOLDERS.flatMap((kind) => given.filter(({ name }) => name === kind));
  });
}

export function spansDoing(
  { objects, pageMoves }: Figure,
  gone: ReadonlySet<FigureObject>,
): Span[] {
  const kept = objects.filter((object) => !gone.has(object));
  return [
    ...kept.flatMap(({ made }) => [made.call, ...made.lines]),
    ...playedBy(kept).flatMap(({ clip }) => chainOf(clip)),
    ...pageMoves.flatMap(({ entering, camera }) =>
      [entering, camera].flatMap((move) => (move ? [move.source, ...move.callers] : [])),
    ),
  ];
}

function playedBy(objects: readonly FigureObject[]): Played[] {
  return objects.flatMap((object) => object.clips.map((clip) => ({ object, clip })));
}

function chainOf({ source, callers }: Clip): Span[] {
  return [source, ...callers.toReversed()];
}

function isPlayedBy(call: Span): (played: Played) => boolean {
  return ({ clip }) => chainOf(clip).some((span) => isSpan(span, call));
}

function hides({ change }: Clip): boolean {
  return (change.property === "opacity" && change.to === 0) || change.property === "hidden";
}

function hidingOf({ clips }: FigureObject): Clip | undefined {
  return clips.find(({ change }) => change.property === "hidden");
}

function needFor({ object, clip }: Played, seen: Seen, step: number): Need {
  const { change } = clip;
  if (!seen.besides(object, step)) return Need.Gone;
  const isEntrance = ENTRANCES.some((effect) => change.property === effect && change.from === 0);
  if (isEntrance && !seen.atEnd(object, step - 1) && seen.atEnd(object, step)) return Need.Enters;
  if (!("to" in change)) return Need.None;
  const same = object.clips.filter((each) => each.change.property === change.property);
  const before = same.findLast((each) => each.step < step)?.change;
  const last = same.findLast((each) => each.step <= step + 1);
  const was = before && "to" in before ? before.to : object.initial[change.property];
  const isSame = JSON.stringify(was) === JSON.stringify(change.to);
  return last === clip && !isSame ? Need.Lasts : Need.None;
}
