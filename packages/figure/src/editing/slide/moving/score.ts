import { entranceOf } from "../../../animation/frame";
import { numberAt } from "../../../animation/progress";
import { type Clip, FigureObject, type Making } from "../../../objects/object";
import { type Change, ObjectKind } from "../../../objects/shape";
import type { Figure } from "../../../run";

type Reading = {
  isCut?: (clip: Clip) => boolean;
  momentOf?: (moment: Clip | Making) => readonly [step: number, seconds?: string];
  madeIn?: (object: FigureObject) => number;
};

const GONE = '{"ref":null}';
const REFERENCES = /\{"ref":\d+\}/g;
const ANY = '"any"';

export function hasSameEffect(before: Figure, after: Figure): boolean {
  const effects = [before, after].map(({ objects, stepLengths }) => [
    stepLengths.length,
    ...rolesOf(objects, { isCut: () => true }),
    ...clipsIn(objects, () => []).toSorted(),
  ]);
  return JSON.stringify(effects[0]) === JSON.stringify(effects[1]);
}

export function playsAlike(
  before: Figure,
  after: Figure,
  gone: ReadonlySet<FigureObject>,
  isCut: (clip: Clip) => boolean = () => false,
  cutStep = -1,
): boolean {
  const kept = before.objects.filter((object) => !gone.has(object));
  const cut = before.objects.flatMap((object) =>
    gone.has(object) ? object.clips : object.clips.filter(isCut),
  );
  const [then, now] = [countSteps(kept, isCut), countSteps(after.objects)];
  const retimed = new Set([cutStep, ...cut.map(({ step }) => step)]);
  const emptied = new Set([...retimed, ...[...gone].map(({ made }) => made.step)]);
  const loose = new Set([...retimed].map(then));
  const read = (
    objects: readonly FigureObject[],
    countOf: (step: number) => number,
    isGone?: (clip: Clip) => boolean,
  ) => [
    ...rolesOf(objects, { isCut: isGone, momentOf: ({ step }) => [countOf(step)] }),
    ...turnsIn(objects, ({ step, seconds }) =>
      loose.has(countOf(step)) ? null : `${countOf(step)} ${roughly(seconds)}`,
    ),
  ];
  const isSame = (step: number, left: number) =>
    then(step) === now(left) &&
    (retimed.has(step) || lengthOf(before, step) === lengthOf(after, left));
  const isEmpty = (step: number) => emptied.has(step) && then(step) < 0;
  return (
    keepsSteps(before, after, isSame, isEmpty) &&
    areAlike(read(kept, then, isCut), read(after.objects, now)) &&
    !regroups([before, kept], [after, after.objects])
  );
}

function keepsSteps(
  { stepLengths }: Figure,
  after: Figure,
  isSame: (step: number, left: number) => boolean,
  isEmpty: (step: number) => boolean,
): boolean {
  let removed = new Set([0]);
  for (const step of stepLengths.keys()) {
    const kept = [...removed].filter((count) => isSame(step, step - count));
    const without = isEmpty(step) ? [...removed].map((count) => count + 1) : [];
    removed = new Set([...kept, ...without]);
  }
  return removed.has(stepLengths.length - after.stepLengths.length);
}

function lengthOf({ stepLengths }: Figure, step: number): number {
  return roughly(stepLengths[step] ?? 0);
}

type Grouping = readonly [figure: Figure, objects: readonly FigureObject[]];

export function regroups(before: Grouping, after: Grouping): boolean {
  const known = groupsIn(before);
  return groupsIn(after).some((group) => !known.includes(group));
}

function groupsIn([{ groups }, objects]: Grouping): string[] {
  return groups.map((group) =>
    objects.flatMap((each, index) => (group.objects.includes(each) ? index : [])).join(),
  );
}

export function keepsLengths(before: Figure, after: Figure, touched: ReadonlySet<number>): boolean {
  const steps = [...before.stepLengths.keys()];
  return (
    after.stepLengths.length === steps.length &&
    steps.every((step) => touched.has(step) || lengthOf(before, step) === lengthOf(after, step))
  );
}

export function turnsIn(
  objects: readonly FigureObject[],
  timeOf: (moment: Clip | Making) => string | null,
): string[] {
  const turns = objects.flatMap((object, index) => {
    const player = playerOf(object, index);
    return [object.made, ...object.clips].flatMap((moment) => {
      const time = timeOf(moment);
      const place = numberAt(object, "slot", moment);
      return time === null ? [] : { step: moment.step, player, place, time };
    });
  });
  return turns
    .toSorted(
      (one, other) =>
        one.step - other.step || one.player.localeCompare(other.player) || one.place - other.place,
    )
    .map(({ player, time }) => `${player} ${time}`);
}

export function playerOf({ shape, id }: FigureObject, place = id): string {
  return shape.kind === ObjectKind.Bar ? shape.kind : String(place);
}

export function areAlike(before: readonly string[], after: readonly string[]): boolean {
  return (
    before.length === after.length &&
    before.every((role, index) => isSameRole(role, after[index] ?? ANY))
  );
}

function isSameRole(role: string, now: string): boolean {
  const [named, naming] = [role, now].map((each) => each.match(REFERENCES)?.join());
  return role === now || role === ANY || (role.includes(GONE) && named === naming);
}

export function rolesOf(
  objects: readonly FigureObject[],
  {
    isCut = () => false,
    momentOf = ({ step }) => [step],
    madeIn = ({ made }) => momentOf(made)[0],
  }: Reading = {},
): string[] {
  const places = new Map(objects.map((object, index) => [object, index]));
  const write = (settings: unknown) =>
    JSON.stringify(settings, (_, value: unknown) => {
      if (value instanceof FigureObject) return { ref: places.get(value) ?? null };
      return typeof value === "bigint" ? String(value) : value;
    });
  return objects.flatMap((object) => {
    const { shape, initial, placements, clips } = object;
    const { parts } = "chart" in shape ? shape.chart : object;
    const isWhole = parts.every((part) => places.has(part));
    const played = new Set(clips.map(({ source }) => source));
    const placed = placements.filter(({ call, asked }) => asked.length > 0 && !played.has(call));
    const kept = clips
      .filter((clip) => !isCut(clip))
      .toSorted((one, other) => momentOf(one)[0] - momentOf(other)[0]);
    return [
      write([madeIn(object), shape.kind, initial.text, "labels" in shape && shape.labels]),
      isWhole ? write({ ...initial, x: null, y: null }) : ANY,
      isWhole ? write([shape, placed.map(({ asked }) => asked)]) : ANY,
      ...kept.map((clip) =>
        write([
          momentOf(clip),
          clip.duration,
          outcomeOf(clip.change, isWhole),
          askedBy(object, clip),
        ]),
      ),
    ];
  });
}

function countSteps(
  objects: readonly FigureObject[],
  isCut: (clip: Clip) => boolean = () => false,
): (step: number) => number {
  const moments = objects.flatMap(({ made, clips }) => [
    made,
    ...clips.filter((clip) => !isCut(clip)),
  ]);
  const used = [...new Set(moments.map(({ step }) => step))].toSorted((one, other) => one - other);
  return (step) => used.indexOf(step);
}

function outcomeOf(change: Change, isWhole: boolean): unknown {
  const { property } = change;
  const isPlace = property === "x" || property === "y" || (property === "slot" && !isWhole);
  return isPlace ? property : { ...change, from: null };
}

export function askedBy({ placements }: FigureObject, { source }: Clip): readonly unknown[] | null {
  return placements.find(({ call }) => call === source)?.asked ?? null;
}

export function keepsTimes(
  before: readonly FigureObject[],
  after: readonly FigureObject[],
  isWanted: (clip: Clip) => boolean = () => true,
): boolean {
  const left = Map.groupBy(clipsIn(after, timesOf), (each) => each);
  const others = clipsIn(before, timesOf, isWanted);
  const starts = after.map(startOf);
  return (
    others.every((each) => left.get(each)?.pop() !== undefined) &&
    before.every((object, index) => {
      const [then, now] = [startOf(object), starts[index]];
      return then === null || now === null || then === now;
    })
  );
}

function clipsIn(
  objects: readonly FigureObject[],
  write: (clip: Clip) => number[],
  isWanted: (clip: Clip) => boolean = () => true,
): string[] {
  return objects.flatMap(({ clips }, index) =>
    clips
      .filter(isWanted)
      .map((clip) =>
        JSON.stringify([index, clip.step, { ...clip.change, from: null }, write(clip)]),
      ),
  );
}

function startOf(object: FigureObject): string | null {
  const { step, seconds } = object.made;
  return enters(object) ? null : `${step} ${roughly(seconds)}`;
}

export function enters(object: FigureObject): boolean {
  const { parts } = object;
  return parts.length > 0 ? parts.every(enters) : entranceOf(object) !== null;
}

function timesOf({ seconds, duration }: Clip): number[] {
  return [roughly(seconds), roughly(duration)];
}

export function roughly(seconds: number): number {
  return Math.round(seconds * 100 + 0.01);
}
