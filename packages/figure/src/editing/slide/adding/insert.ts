import { frameAt } from "../../../animation/frame";
import { type AnimationName, animationNamed } from "../../../language/animations";
import { anchorOf, union } from "../../../objects/boxes";
import type { FigureObject } from "../../../objects/object";
import { CENTER, Color, type Point, SLIDE_HEIGHT, SLIDE_WIDTH } from "../../../objects/slide";
import type { Figure } from "../../../run";
import type { Span, Statement } from "../../../syntax/tree";
import { isMadeIn, isWithin, spotOf, startsStep } from "../../program/blocks";
import { above, atEnd, below, distinct, type Edit, edited, writeNumber } from "../../program/edits";
import { freeName, type Target } from "../../program/names";
import { movesPagesAlike, NO_PAGE_MOVES } from "../../program/pages";
import { roundsOf, testFor, testForStep, when } from "../../program/repeats";
import { type NewObject, writeNew } from "../../program/write";
import { onSlide, placesByDistance } from "../moving/places";
import { keepsTimes } from "../moving/score";
import { idsOf } from "../moving/units";

export type Addition = { figure: Figure; added: Span };

export const APART: Point = { x: 3, y: 3 };
const GLIDE = 20;
const GAP = 1;
const PLACES = placesByDistance();
const FAR_PLACES = PLACES.filter(({ x, y }) => Math.hypot(x, y) >= GLIDE);
const NEW_STEP = "step()";
const NOWHERE: Span = { from: -1, to: -1 };
const NEEDS_NO_GAP = /^\s*(step\(\).*)?$|:\s*$/;
const LEAVING = new Set<Statement["kind"]>(["break", "continue", "return"]);

export function addObject(
  figure: Figure,
  made: NewObject,
  step: number,
  at?: Point,
): Addition | null {
  return addObjects(figure, [made], step, at);
}

export function addObjects(
  figure: Figure,
  all: readonly NewObject[],
  step: number,
  at?: Point,
): Addition | null {
  const taken = new Set(figure.names.keys());
  const apart = Math.min(APART.y, SLIDE_HEIGHT / all.length);
  const across = apart * (all.length - 1);
  const named = all.map((made, index) => {
    const name = freeName(made.name ?? made.kind.toLowerCase(), taken);
    taken.add(name);
    const { x, y } = onSlide(at ?? made.start ?? CENTER, { x: across, y: across });
    return { name, made, x: x + index * apart, y: y + index * apart };
  });
  const add = (by: Point) => {
    const lines = named.map(
      ({ name, made, x, y }) => `${name} = ${writeNew(made, { x: x + by.x, y: y + by.y })}`,
    );
    return addLines(figure, lines.join("\n"), step);
  };
  const first = add({ x: 0, y: 0 });
  const by = first && !at && emptiestPlace(first.figure, objectsMadeIn(first), step);
  return by && (by.x !== 0 || by.y !== 0) ? add(by) : first;
}

export function addLines(figure: Figure, lines: string, step: number): Addition | null {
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

export function addAnimation(
  figure: Figure,
  name: AnimationName,
  step: number,
  targets: readonly Target[],
  write: (target: Target) => string,
): Addition | null {
  const calls = targets.map((target) => `${target.path}.${name}(${write(target)})`);
  const line = calls.length > 1 ? `with together:\n    ${calls.join("\n    ")}` : calls.join();
  return addPlaying(
    figure,
    line,
    step,
    targets.flatMap(({ objects }) => objects),
  );
}

function addPlaying(
  figure: Figure,
  line: string,
  step: number,
  animated: readonly FigureObject[],
): Addition | null {
  const allowed = idsOf(animated);
  let pushing: Addition | null = null;
  let repeating: Addition | null = null;
  for (const addition of additionsIn(figure, step, line)) {
    const playing = stepsPlaying(addition);
    if (![...(playing.get(step) ?? [-1])].every((id) => allowed.has(id))) continue;
    if (playing.size > 1) repeating ??= addition;
    else if (keepsTimes(figure.objects, addition.figure.objects)) return addition;
    else pushing ??= addition;
  }
  return pushing ?? repeating;
}

export function addStep(figure: Figure, step: number): Addition | null {
  const pageMoves = figure.pageMoves.toSpliced(step + 1, 0, NO_PAGE_MOVES);
  const spots = [...onlyInStep(figure, step, NEW_STEP)].flatMap((line) =>
    spotsInStep(figure, step, line),
  );
  const edits = spots.map((edit) => spaced(figure.program.source, edit));
  for (const addition of additionsAt(figure, edits)) {
    const keepsPages = movesPagesAlike(pageMoves, addition.figure.pageMoves);
    if (keepsPages && isEmptyStep(addition, step + 1, figure.stepStarts.length + 1)) {
      return addition;
    }
  }
  return null;
}

function spaced(source: string, edit: Edit): Edit {
  const { from, to, insert } = edit;
  const start = source.lastIndexOf("\n", from - 1) + 1;
  const line = source.slice(start, from);
  if (insert.startsWith("\n")) {
    return NEEDS_NO_GAP.test(line) ? edit : { from, to, insert: `\n${insert}` };
  }
  if (start === 0 || line.trim() !== "") return edit;
  const before = source.slice(source.lastIndexOf("\n", start - 2) + 1, start - 1);
  if (before.trim() === "") return { from, to, insert: `${insert.trimEnd()}\n\n${line}` };
  return NEEDS_NO_GAP.test(before) ? edit : { from: start, to, insert: `\n${line}${insert}` };
}

export function* additionsIn(figure: Figure, step: number, line: string): Generator<Addition> {
  for (const lines of onlyInStep(figure, step, line)) {
    yield* additionsAt(figure, spotsInStep(figure, step, lines));
  }
}

function isEmptyStep({ figure, added }: Addition, step: number, count: number): boolean {
  const { stepStarts } = figure;
  const isNext = stepStarts[step - 1]?.some((line) => isWithin(line, added)) ?? false;
  const seen = frameAt(figure, { step, seconds: Infinity }).filter(({ visible }) => visible);
  return (
    isNext &&
    stepStarts.length === count &&
    seen.every(({ object: { made, placements, clips } }) =>
      [made, ...placements, ...clips].every((each) => each.step !== step),
    )
  );
}

export function* onlyInStep(figure: Figure, step: number, line: string): Generator<string> {
  yield line;
  const spot = spotOf(figure.program, figure.stepStarts[step - 1]?.at(-1) ?? NOWHERE);
  const last = spot?.block.at(-1);
  for (const test of [
    testForStep(figure, step),
    testForStep(figure, step + 1),
    last ? testFor(roundsOf(figure, last), (round) => round.step === step) : null,
  ]) {
    if (test) yield when(test, line);
  }
}

export function stepsPlaying({ figure, added }: Addition): Map<number, Set<number>> {
  const playing = new Map<number, Set<number>>();
  for (const { id, clips } of figure.objects) {
    for (const { step, source } of clips) {
      if (!isWithin(source, added)) continue;
      playing.set(step, (playing.get(step) ?? new Set()).add(id));
    }
  }
  return playing;
}

export function objectsMadeIn({ figure, added }: Addition): FigureObject[] {
  return figure.objects.filter(isMadeIn(added)).filter(({ shape }) => !("chart" in shape));
}

export function spotsInStep(figure: Figure, step: number, line: string): Edit[] {
  const { program, stepStarts } = figure;
  const { source, statements } = program;
  const lastBeforeNext = (following: readonly Statement[]) => {
    const next = following.findIndex((statement) => startsStep(figure, statement));
    const last = (next < 0 ? following : following.slice(0, next)).at(-1);
    if (!last) return [];
    return [LEAVING.has(last.kind) ? above(source, last, line) : below(source, last, line)];
  };
  const nextStart = stepStarts[step]?.at(-1);
  if (step === 0) {
    const [first] = statements;
    const otherwise = first ? above(source, first, line) : atEnd(source, line);
    const beforeNext = nextStart ? [above(source, nextStart, line)] : [];
    return [...lastBeforeNext(statements), ...beforeNext, otherwise];
  }
  const last = statements.at(-1);
  return (stepStarts[step - 1] ?? []).flatMap((start) => {
    const spot = spotOf(program, start);
    return [
      ...(spot ? lastBeforeNext(spot.block.slice(spot.index + 1)) : []),
      ...(nextStart ? [above(source, nextStart, line)] : []),
      ...(last && !nextStart ? [below(source, last, line)] : []),
      below(source, start, line),
    ];
  });
}

function* additionsAt(figure: Figure, spots: readonly Edit[]): Generator<Addition> {
  for (const edit of distinct(spots)) {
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

function emptiestPlace(
  figure: Figure,
  objects: readonly FigureObject[],
  step: number,
): Point | null {
  const covered = PLACES.map(coveredBy(figure, objects, step));
  const least = Math.min(...covered);
  return least < Infinity ? (PLACES[covered.indexOf(least)] ?? null) : null;
}

function coveredBy(
  figure: Figure,
  objects: readonly FigureObject[],
  step: number,
): (by: Point) => number {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const seen = frame.filter(({ visible, look }) => visible && look.opacity > 0);
  const own = union(objects.flatMap(({ id }) => frame[id]?.box ?? []));
  const ids = idsOf(objects);
  const others = seen
    .filter(({ object: { id, shape } }) => !ids.has(id) && !("chart" in shape))
    .map(({ box }) => box);
  return (by) => {
    const [x, y] = [own.x + by.x, own.y + by.y];
    const isInside =
      Math.min(x, SLIDE_WIDTH - x) >= own.width / 2 + GAP &&
      Math.min(y, SLIDE_HEIGHT - y) >= own.height / 2 + GAP;
    if (!isInside) return Infinity;
    const areas = others.map(
      (box) =>
        overlap(box.x - x, box.width, own.width) * overlap(box.y - y, box.height, own.height),
    );
    return Math.round(areas.reduce((sum, area) => sum + area, 0) * 100) / 100;
  };
}

function overlap(apart: number, one: number, other: number): number {
  return Math.max(0, Math.min((one + other) / 2 - Math.abs(apart), one, other) + GAP);
}

export function settingsFor(
  figure: Figure,
  name: AnimationName,
  step: number,
  objects: readonly FigureObject[],
  words: string,
): string {
  if (name === "glide_to") {
    const frame = frameAt(figure, { step, seconds: Infinity });
    const { x, y } = anchorOf(objects.flatMap(({ id }) => frame[id] ?? []));
    const covered = coveredBy(figure, objects, step);
    const by = FAR_PLACES.find((place) => covered(place) === 0) ?? {
      x: x + GLIDE < SLIDE_WIDTH ? GLIDE : -GLIDE,
      y: 0,
    };
    return `(${writeNumber(Math.round(x + by.x))}, ${writeNumber(Math.round(y + by.y))})`;
  }
  if (name === "recolor") {
    return objects.some(({ look }) => look.color === Color.Green) ? Color.Blue : Color.Green;
  }
  if (name === "change_to") return JSON.stringify(words);
  return animationNamed(name).example ?? "";
}
