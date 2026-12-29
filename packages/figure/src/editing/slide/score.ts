import type { FigureObject } from "../../figure/object";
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
