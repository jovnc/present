import {
  type Drawn,
  type Figure,
  type FigureObject,
  haveSame,
  inOrder,
  ObjectKind,
  unitsAround,
  unitsIn,
  wholeOf,
} from "@present/figure";

const FEWEST_TO_SPREAD = 3;

export function seenIn(frame: readonly Drawn[]): Drawn[] {
  return inOrder(frame.filter(({ visible, look }) => visible && look.opacity > 0));
}

export function unitOf(figure: Figure, object: FigureObject): FigureObject[] {
  return unitsAround(figure, object)[0] ?? [object];
}

export function isGrouped({ groups }: Figure, selected: readonly FigureObject[]): boolean {
  return groups.some(({ objects }) => haveSame(objects, selected));
}

export function canGroup(figure: Figure, selected: readonly FigureObject[]): boolean {
  const [first] = selected;
  const wholes = new Set(selected.map(wholeOf));
  return first !== undefined && wholes.size > 1 && !haveSame(unitOf(figure, first), selected);
}

export function canAlign(figure: Figure, selected: readonly FigureObject[]): boolean {
  return unitsIn(figure, selected).length > 0;
}

export function canSpread(figure: Figure, selected: readonly FigureObject[]): boolean {
  return unitsIn(figure, selected).length >= FEWEST_TO_SPREAD;
}

export function areIcons(objects: readonly FigureObject[]): boolean {
  return objects.every(({ shape }) => shape.kind === ObjectKind.Icon);
}
