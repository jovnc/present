import { union } from "../../figure/boxes";
import { frameAt } from "../../figure/frame";
import type { FigureObject } from "../../figure/object";
import { CENTER, type Point, SLIDE_HEIGHT, SLIDE_WIDTH } from "../../figure/slide";
import type { Figure } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isWithin } from "../program/blocks";
import { above, atEnd, below, type Edit, edited } from "../program/edits";
import { freeName } from "../program/names";
import { type NewObject, writeNew } from "../program/write";

type Addition = { figure: Figure; added: Span };

const GAP = 1;
const PLACES = placesByDistance();

export function addObject(
  figure: Figure,
  made: NewObject,
  step: number,
  at?: Point,
): Addition | null {
  const { start = CENTER } = made;
  const name = freeName(made.name ?? made.kind.toLowerCase(), figure.names);
  const add = (place: Point) => addLines(figure, `${name} = ${writeNew(made, place)}`, step);
  if (at) return add(at);
  const first = add(start);
  const by = first && roomFor(first.figure, objectsMadeIn(first), step);
  return by && (by.x !== 0 || by.y !== 0) ? add({ x: start.x + by.x, y: start.y + by.y }) : first;
}

function addLines(figure: Figure, lines: string, step: number): Addition | null {
  const { program, objects } = figure;
  const { source, statements } = program;
  const makers = new Set(objects.map(({ made }) => made.lines[0]?.from));
  const making = statements.filter(({ from }) => makers.has(from)).toReversed();
  const [first] = statements;
  const last = lastStatementIn(figure, step);
  const spots = [
    ...(last ? [below(source, last, lines)] : []),
    ...making.map((statement) => below(source, statement, lines)),
    first ? above(source, first, lines) : atEnd(source, lines),
  ];
  for (const addition of additionsAt(figure, spots)) {
    const frame = frameAt(addition.figure, { step, seconds: Infinity });
    if (objectsMadeIn(addition).every(({ id }) => frame[id]?.visible)) return addition;
  }
  return null;
}

function lastStatementIn({ program, stepStarts }: Figure, step: number): Statement | null {
  const { statements } = program;
  const starting = (index: number) => {
    const [line] = stepStarts[index] ?? [];
    return line ? statements.findIndex((statement) => isWithin(line, statement)) : -1;
  };
  const start = starting(step - 1);
  const next = starting(step);
  if (start < 0 || start === next) return null;
  return statements.at(next < 0 ? -1 : next - 1) ?? null;
}

function objectsMadeIn({ figure, added }: Addition): FigureObject[] {
  return figure.objects.filter(
    ({ made, shape }) => !("chart" in shape) && isWithin(made.lines[0] ?? made.call, added),
  );
}

function* additionsAt(figure: Figure, spots: readonly Edit[]): Generator<Addition> {
  for (const edit of spots) {
    const next = edited(figure, [edit]);
    const from = edit.from + edit.insert.search(/\S/);
    const added = { from, to: edit.from + edit.insert.trimEnd().length };
    if (next && playsAsBefore(figure, next, added)) yield { figure: next, added };
  }
}

function playsAsBefore(before: Figure, after: Figure, added: Span): boolean {
  const made = new Set(objectsMadeIn({ figure: after, added }));
  const others = after.objects
    .filter((object) => !made.has(object))
    .flatMap(({ clips }) => clips.filter(({ source }) => !isWithin(source, added)));
  const starts = after.stepStarts.filter((lines) => !lines.some((line) => isWithin(line, added)));
  return (
    starts.length === before.stepStarts.length &&
    others.length === before.objects.flatMap(({ clips }) => clips).length
  );
}

function roomFor(figure: Figure, objects: readonly FigureObject[], step: number): Point | null {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const seen = frame.filter(({ visible, look }) => visible && look.opacity > 0);
  const own = union(objects.flatMap(({ id }) => frame[id]?.box ?? []));
  const ids = new Set(objects.flatMap(({ id, parts }) => [id, ...parts.map((part) => part.id)]));
  const others = seen.filter(({ object }) => !ids.has(object.id)).map(({ box }) => box);
  const isFree = (by: Point) => {
    const [x, y] = [own.x + by.x, own.y + by.y];
    const isInside =
      Math.min(x, SLIDE_WIDTH - x) >= own.width / 2 + GAP &&
      Math.min(y, SLIDE_HEIGHT - y) >= own.height / 2 + GAP;
    return (
      isInside &&
      others.every(
        (box) =>
          Math.abs(box.x - x) >= (box.width + own.width) / 2 + GAP ||
          Math.abs(box.y - y) >= (box.height + own.height) / 2 + GAP,
      )
    );
  };
  return PLACES.find(isFree) ?? null;
}

function placesByDistance(): Point[] {
  const across = Array.from({ length: 21 }, (_, index) => (10 - index) * 5);
  const down = Array.from({ length: 27 }, (_, index) => (13 - index) * 2);
  return across
    .flatMap((x) => down.map((y) => ({ x, y })))
    .toSorted((one, other) => Math.hypot(one.x, one.y) - Math.hypot(other.x, other.y));
}
