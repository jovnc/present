import { parser } from "@lezer/python";

import { type Drawn, frameAt, seenIn } from "../../../animation/frame";
import { joinedBy, wholeOf } from "../../../language/moving";
import { union } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import { type Figure, runFigure } from "../../../run";
import { isBinding, isSettingName, namesWithin } from "../../../syntax/nodes";
import type { Span } from "../../../syntax/tree";
import { isMadeIn, isWithin } from "../../program/blocks";
import { applyEdits } from "../../program/edits";
import { freeName } from "../../program/names";
import { movesPagesAlike } from "../../program/pages";
import { writeCopy } from "../../program/write";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { serialize } from "../moving/positions";
import { rolesOf, roughly } from "../moving/score";
import { type Addition, addLines, APART, objectsMadeIn } from "./insert";

const MOST_TRIES = 100;
const SAME_SPOT = 0.1;
const LINKS = ["chart", "start", "end"];

type Place = { figure: Figure; step: number };
type Changed = { whole: FigureObject; lines: readonly Span[]; duration: number; step: number };

export function copyObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  to: Place = { figure, step: moment.step },
): string {
  const wholes = new Set(picked.map(wholeOf));
  const { lines, copied } = linesMaking(figure, wholes, moment.step);
  const others = [...wholes].filter((object) => !copied.has(object));
  const drawn = writtenOut(figure, others, moment);
  const written = [...lines, ...drawn].join("\n");
  const added = lines.length > 0 ? placed(to.figure, written, to.step) : null;
  const originals = figure.objects.filter((object) => copied.has(object));
  const copies = added ? objectsMadeIn(added) : [];
  const isCopy =
    lines.length === 0 ||
    (added &&
      copies.length === originals.length + drawn.length &&
      looksOf(added.figure, copies.slice(0, originals.length), to.step) ===
        looksOf(figure, originals, moment.step) &&
      keepsOthers(to.figure, added) &&
      movedApart(added, to.step, APART));
  return isCopy ? written : writtenOut(figure, [...wholes], moment).join("\n");
}

export function writeOut(figure: Figure): Figure {
  const wholes = new Set(figure.objects.map(wholeOf));
  const lines = writtenOut(figure, [...wholes], { step: 0, seconds: Infinity });
  const result = runFigure(lines.join("\n"), figure.measure);
  return result.ok ? result.figure : figure;
}

export function pasteObjects(
  figure: Figure,
  copied: string,
  step: number,
  { by, at }: { by?: Point; at?: Point | undefined } = {},
): Addition | null {
  const added = placed(figure, copied, step);
  if (!added) return null;
  const frame = frameAt(added.figure, { step, seconds: Infinity });
  const isCopy = isMadeIn(added.added);
  const copies = frame.filter(({ object }) => isCopy(object) && !("chart" in object.shape));
  const others = frame.filter(({ object }) => !isCopy(object));
  return (
    (at && movedApart(added, step, toMiddle(copies, at))) ??
    movedApart(added, step, by ?? toFreeSpot(copies, others)) ??
    added
  );
}

function toMiddle(copies: readonly Drawn[], { x, y }: Point): Point {
  const middle = union(copies.map(({ box }) => box));
  return { x: x - middle.x, y: y - middle.y };
}

function toFreeSpot(copies: readonly Drawn[], others: readonly Drawn[]): Point {
  const seen = seenIn(others);
  const by = { x: 0, y: 0 };
  for (let count = 0; count < MOST_TRIES; count += 1) {
    if (!copies.some((copy) => seen.some((other) => isOnTop(copy, by, other)))) break;
    by.x += APART.x;
    by.y += APART.y;
  }
  return by;
}

function isOnTop(copy: Drawn, by: Point, other: Drawn): boolean {
  if (copy.object.shape.kind !== other.object.shape.kind) return false;
  const [from, to] = [spotOf(copy), spotOf(other)];
  return Math.hypot(from.x + by.x - to.x, from.y + by.y - to.y) < SAME_SPOT;
}

function spotOf({ line, box, look }: Drawn): Point {
  return line ? box : look;
}

function movedApart(addition: Addition, step: number, apart: Point): Addition | null {
  if (apart.x === 0 && apart.y === 0) return addition;
  const { figure, added } = addition;
  const plan = planMoves(figure, objectsMadeIn(addition), { step, seconds: Infinity });
  const moved = plan.ok && plan.others === 0 ? dropAt(plan.moves, apart) : null;
  if (!moved) return null;
  const grown = moved.figure.program.source.length - figure.program.source.length;
  return { figure: moved.figure, added: { from: added.from, to: added.to + grown } };
}

function linesMaking(
  { program, objects, groups }: Figure,
  wholes: ReadonlySet<FigureObject>,
  step: number,
) {
  const copied = new Set<FigureObject>();
  const making = program.statements.filter((statement) => {
    const made = objects.filter(
      ({
        made: {
          lines: [line],
        },
      }) => line && isWithin(line, statement),
    );
    const grouped = groups
      .filter(({ call }) => isWithin(call, statement))
      .flatMap((group) => group.objects);
    const all = [...made, ...grouped].map(wholeOf);
    const isCopied = all.every((object) => {
      const ends = joinedBy(object);
      return wholes.has(object) && (ends.length === 0 || ends.some((end) => wholes.has(end)));
    });
    if (all.length === 0 || !isCopied) return false;
    for (const object of all) copied.add(object);
    return true;
  });
  const changes = objects.flatMap(changesTo);
  const isOwn = (change: Changed) =>
    copied.has(change.whole) && change.duration === 0 && change.step <= step;
  // Such as `row[1].set(width=16)` or `row[1].recolor(RED, duration=0)`.
  const isAtOnce = (statement: Span) => {
    const done = changes.filter(({ lines: [line] }) => line && isWithin(line, statement));
    return done.length > 0 && done.every(isOwn);
  };
  const kept = program.statements.filter(
    (statement) => making.includes(statement) || isAtOnce(statement),
  );
  const lines = kept.map(({ from, to }) => program.source.slice(from, to));
  return { lines, copied };
}

function changesTo(object: FigureObject): Changed[] {
  const whole = wholeOf(object);
  const { settings, placements, clips, made } = object;
  return [
    ...settings.map(({ lines }) => ({ whole, lines, duration: 0, step: made.step })),
    ...placements.map(({ lines, step }) => ({ whole, lines, duration: 0, step })),
    ...clips.map(({ callers, source, duration, step }) => {
      return { whole, lines: [...callers, source], duration, step };
    }),
  ];
}

// What you see of each thing at the end of a step.
function looksOf(figure: Figure, objects: readonly FigureObject[], step: number): string {
  const frame = frameAt(figure, { step, seconds: Infinity });
  const lookOf = ({ id, shape, parts }: FigureObject): string => {
    const { look, box, line } = frame[id] ?? {};
    const inOrder = parts.toSorted((one, other) => one.id - other.id);
    return serialize([shape, look?.text, look?.color, box, line, inOrder.map(lookOf)], LINKS);
  };
  return objects.map(lookOf).join();
}

function keepsOthers(before: Figure, { figure, added }: Addition): boolean {
  const isCopy = isMadeIn(added);
  const objects = figure.objects.filter((object) => !isCopy(object));
  return (
    stateOf(before) === stateOf({ ...figure, objects }) &&
    movesPagesAlike(before.pageMoves, figure.pageMoves)
  );
}

function stateOf({ objects, waits }: Figure): string {
  const roles = rolesOf(objects, {
    momentOf: ({ step, seconds }) => [step, String(roughly(seconds))],
  });
  return JSON.stringify([waits, roles, objects.map(({ look: { x, y } }) => [x, y])]);
}

function writtenOut(figure: Figure, objects: readonly FigureObject[], moment: Moment): string[] {
  const frame = frameAt(figure, moment);
  const taken = new Set(figure.names.keys());
  return objects.flatMap(({ id, shape, parts }) => {
    const drawn = frame[id];
    if (!drawn) return [];
    const [color = drawn.look.color, ...others] = new Set(
      parts.flatMap((part) => frame[part.id]?.look.color ?? []),
    );
    const look = others.length === 0 ? { ...drawn.look, color } : drawn.look;
    const written = writeCopy({ ...drawn, look });
    if (!written) return [];
    const name = freeName(shape.kind.toLowerCase(), taken);
    taken.add(name);
    return `${name} = ${written}`;
  });
}

function placed(figure: Figure, copied: string, step: number): Addition | null {
  const added = addLines(figure, renamed(copied, figure.names), step);
  const isElsewhere = added?.figure.stepLengths.length !== figure.stepLengths.length;
  return added && !isElsewhere && objectsMadeIn(added).length > 0 ? added : null;
}

function renamed(copied: string, names: Figure["names"]): string {
  const textOf = ({ from, to }: { from: number; to: number }) => copied.slice(from, to);
  const all = namesWithin(parser.parse(copied).topNode);
  const taken = new Set(names.keys());
  const fresh = new Map<string, string>();
  const named = all.filter((node) => node.parent?.name === "AssignStatement" && isBinding(node));
  for (const name of new Set(named.map(textOf))) {
    if (taken.has(name)) fresh.set(name, freeName(name.replace(/\d+$/, ""), taken));
    taken.add(fresh.get(name) ?? name);
  }
  const edits = all
    .filter((node) => !isSettingName(node))
    .flatMap(({ from, to }) => {
      const insert = fresh.get(copied.slice(from, to));
      return insert ? [{ from, to, insert }] : [];
    });
  return applyEdits(copied, edits);
}
