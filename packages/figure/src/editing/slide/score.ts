import type { Clip, FigureObject } from "../../figure/object";
import type { Change } from "../../figure/shape";
import type { Figure } from "../../run";

export function outcomeOf(change: Change): unknown {
  const isPlace = "from" in change && typeof change.to === "number";
  return isPlace ? change.property : { ...change, from: null };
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

export function keepsTimes(before: Figure, after: Figure): boolean {
  const left = Map.groupBy(clipsIn(after.objects), (each) => each);
  const starts = after.objects.map(startOf);
  return (
    clipsIn(before.objects).every((each) => left.get(each)?.pop() !== undefined) &&
    before.objects.every((object, index) => {
      const [then, now] = [startOf(object), starts[index]];
      return then === null || now === null || then === now;
    })
  );
}

function clipsIn(objects: readonly FigureObject[]): string[] {
  return objects.flatMap(({ id, clips }) =>
    clips.map((clip) =>
      JSON.stringify([id, clip.step, { ...clip.change, from: null }, timesOf(clip)]),
    ),
  );
}

function startOf({ made, clips }: FigureObject): string | null {
  const enters = clips.some(({ change }) => "from" in change && change.from === 0);
  return enters ? null : `${made.step} ${roughly(made.seconds)}`;
}

function timesOf({ seconds, duration }: Clip): number[] {
  return [roughly(seconds), roughly(duration)];
}

function roughly(seconds: number): number {
  return Math.round(seconds * 100 + 0.01);
}
