import type { AnimationName } from "../../language/animations";
import { quotedFor } from "../../language/display";
import { animationsOn, objectsIn } from "../../language/members";
import { Dict, sequenceOf, Tuple, type Value } from "../../language/values";
import { FigureObject } from "../../objects/object";
import { type Figure, runFigure, runProgram } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isWithin } from "./blocks";
import { below, type Edit } from "./edits";

export type Target = {
  path: string;
  objects: readonly FigureObject[];
  animations: readonly AnimationName[];
};

const NOWHERE = { from: 0, to: 0 };
const FREE = { spend: () => {} };

export function targetsFor(
  { program, measure }: Figure,
  step: number,
): (object: FigureObject) => Target[][] {
  const { names } = runProgram(program, measure, { lastStep: step });
  return (object) => targetsIn(names, object);
}

function targetsIn(names: Figure["names"], { id }: FigureObject): Target[][] {
  const isObject = (value: Value) => value instanceof FigureObject && value.id === id;
  return [...names]
    .flatMap((named) => {
      const chain = chainTo(isObject, named);
      return chain.length > 0 ? [chain] : [];
    })
    .toSorted((a, b) => a.length - b.length)
    .map((chain) =>
      chain.flatMap(({ path, value }) => {
        const objects = objectsIn(value) ?? [];
        return objects.length > 0 ? [{ path, objects, animations: animationsOn(value) }] : [];
      }),
    );
}

export function pathTo(value: Value, names: Iterable<readonly [string, Value]>): string | null {
  for (const named of names) {
    const link = chainTo((each) => each === value, named).at(-1);
    if (link) return link.path;
  }
  return null;
}

type Link = { path: string; value: Value; around: Link | null };

function chainTo(
  isWanted: (value: Value) => boolean,
  [name, start]: readonly [string, Value],
): Link[] {
  const links: Link[] = [{ path: name, value: start, around: null }];
  const seen = new Set<Value>();
  for (const link of links) {
    const { value } = link;
    if (isWanted(value)) return chainOf(link);
    if (seen.has(value)) continue;
    seen.add(value);
    for (const inside of insideOf(link)) links.push(inside);
  }
  return [];
}

function chainOf(link: Link): Link[] {
  const chain: Link[] = [];
  for (let each: Link | null = link; each; each = each.around) chain.push(each);
  return chain.toReversed();
}

function insideOf(around: Link): Link[] {
  const { path, value } = around;
  if (typeof value === "string") return [];
  if (value instanceof Dict) {
    return [...value.entries.values()].flatMap(({ key, value: item }) =>
      isWritable(key) ? { path: `${path}[${writeKey(key)}]`, value: item, around } : [],
    );
  }
  return (sequenceOf(value) ?? []).map((item, index) => ({
    path: `${path}[${index}]`,
    value: item,
    around,
  }));
}

function isWritable(key: Value): boolean {
  return key instanceof Tuple ? key.items.every(isWritable) : !(key instanceof FigureObject);
}

export function writeKey(key: Value): string {
  return typeof key === "string" ? JSON.stringify(key) : quotedFor(key, FREE, NOWHERE);
}

export function freeName(stem: string, taken: { has: (name: string) => boolean }): string {
  let name = stem;
  for (let count = 2; taken.has(name); count += 1) name = `${stem}${count}`;
  return name;
}

export function makerOf(figure: Figure, { made }: FigureObject): Statement | null {
  return outermost(figure, made.lines);
}

function outermost({ program }: Figure, [line]: readonly Span[]): Statement | null {
  return program.statements.find((statement) => line && isWithin(line, statement)) ?? null;
}

export function targetsAfter(
  { program, measure }: Figure,
  maker: Span,
): (object: FigureObject) => Target[][] {
  const start = runFigure(program.source.slice(0, maker.to), measure);
  return (object) => (start.ok ? targetsIn(start.figure.names, object) : []);
}

export function widestTargets(
  ids: ReadonlySet<number>,
  targetsOf: (id: number) => Target[],
): Target[] | null {
  const widest: Target[] = [];
  const written = new Set<number>();
  for (const id of [...ids].toSorted((one, other) => one - other)) {
    if (written.has(id)) continue;
    const [target] = targetsOf(id)
      .filter(({ objects }) => objects.every((object) => ids.has(object.id)))
      .toSorted((one, other) => other.objects.length - one.objects.length);
    if (!target) return null;
    widest.push(target);
    for (const object of target.objects) written.add(object.id);
  }
  return widest;
}

export function besideMaker(
  figure: Figure,
  object: FigureObject,
  write: (path: string) => string,
  lines: readonly Span[] = object.made.lines,
): Edit | null {
  const maker = outermost(figure, lines);
  const path = maker && pathAfter(figure, maker, object);
  return path ? below(figure.program.source, maker, write(path)) : null;
}

export function pathAfter(figure: Figure, maker: Span, object: FigureObject): string | null {
  const [chain] = targetsAfter(figure, maker)(object);
  return chain?.at(-1)?.path ?? null;
}
