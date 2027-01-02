import { wholeOf } from "../../../language/moving";
import type { FigureObject } from "../../../objects/object";
import type { Figure } from "../../../run";
import { isSpan } from "../../program/blocks";

export function unitsAround(figure: Figure, object: FigureObject): FigureObject[][] {
  const whole = wholeOf(object);
  const groups = figure.groups
    .filter(({ isKept, objects }) => isKept && objects.includes(whole))
    .map(({ objects }) => [...objects]);
  const units = [...groups, rowOf(figure, whole), [whole], [object]];
  return units
    .toSorted((one, other) => other.length - one.length)
    .filter((unit, index, all) => !haveSame(unit, all[index - 1] ?? []));
}

function rowOf({ objects }: Figure, { made }: FigureObject): FigureObject[] {
  return objects.filter((other) => {
    if ("chart" in other.shape || !isSpan(other.made.lines[0], made.lines[0])) return false;
    return (
      isSpan(other.made.call, made.call) || (made.lines.length > 1 && other.made.lines.length > 1)
    );
  });
}

export function idsOf(objects: readonly FigureObject[]): Set<number> {
  return new Set(objects.flatMap(({ id, parts }) => [id, ...parts.map((part) => part.id)]));
}

export function haveSame<Item>(one: readonly Item[], other: readonly Item[]): boolean {
  return one.length === other.length && one.every((item) => other.includes(item));
}
