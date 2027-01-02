import { parser } from "@lezer/python";

import { frameAt } from "../../../animation/frame";
import { joinedBy, wholeOf } from "../../../language/moving";
import { settingsOf } from "../../../language/settings";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { isBinding, isSettingName, namesWithin } from "../../../syntax/nodes";
import type { Span } from "../../../syntax/tree";
import { isMadeIn, isWithin } from "../../program/blocks";
import { applyEdits } from "../../program/edits";
import { freeName } from "../../program/names";
import { movesPagesAlike } from "../../program/pages";
import { writeCopy } from "../../program/write";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { rolesOf, roughly } from "../moving/score";
import { type Addition, addLines, objectsMadeIn } from "./insert";

const APART: Point = { x: 3, y: 3 };

export function copyObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  into = figure,
): string {
  const wholes = new Set(picked.map(wholeOf));
  const { lines, copied } = linesMaking(figure, wholes);
  const others = [...wholes].filter((object) => !copied.has(object));
  const drawn = writtenOut(figure, others, moment);
  const written = [...lines, ...drawn].join("\n");
  const step = into === figure ? moment.step : 0;
  const added = lines.length > 0 ? placed(into, written, step) : null;
  const originals = figure.objects.filter((object) => copied.has(object));
  const copies = added ? objectsMadeIn(added) : [];
  const isCopy =
    lines.length === 0 ||
    (added &&
      copies.length === originals.length + drawn.length &&
      areSetAlike(originals, copies) &&
      keepsOthers(into, added) &&
      movedApart(added, step, APART));
  return isCopy ? written : writtenOut(figure, [...wholes], moment).join("\n");
}

export function pasteObjects(
  figure: Figure,
  copied: string,
  step: number,
  apart = APART,
): Addition | null {
  const added = placed(figure, copied, step);
  return added && (movedApart(added, step, apart) ?? added);
}

function movedApart(addition: Addition, step: number, apart: Point): Addition | null {
  const { figure, added } = addition;
  const plan = planMoves(figure, objectsMadeIn(addition), { step, seconds: Infinity });
  const moved = plan.ok && plan.others === 0 ? dropAt(plan.moves, apart) : null;
  if (!moved) return null;
  const grown = moved.figure.program.source.length - figure.program.source.length;
  return { figure: moved.figure, added: { from: added.from, to: added.to + grown } };
}

function linesMaking({ program, objects, groups }: Figure, wholes: ReadonlySet<FigureObject>) {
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
  const isSetting = (statement: Span) => {
    const changed = objects.filter((object) => isSetIn(object, statement)).map(wholeOf);
    return changed.length > 0 && changed.every((object) => copied.has(object));
  };
  const kept = program.statements.filter(
    (statement) => making.includes(statement) || isSetting(statement),
  );
  const lines = kept.map(({ from, to }) => program.source.slice(from, to));
  return { lines, copied };
}

function areSetAlike(originals: readonly FigureObject[], copies: readonly FigureObject[]): boolean {
  return originals.every((object, index) => {
    const copy = copies[index];
    return copy?.shape.kind === object.shape.kind && setOf(copy) === setOf(object);
  });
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

function setOf({ shape }: FigureObject): string {
  const given = new Map<string, unknown>(Object.entries(shape));
  return JSON.stringify(Object.keys(settingsOf([shape.kind])).map((name) => given.get(name)));
}

function isSetIn({ settings }: FigureObject, statement: Span): boolean {
  return settings.some(({ lines: [line] }) => line && isWithin(line, statement));
}

function writtenOut(figure: Figure, objects: readonly FigureObject[], moment: Moment): string[] {
  const frame = frameAt(figure, moment);
  const taken = new Set(figure.names.keys());
  return objects.flatMap(({ id, shape }) => {
    const drawn = frame[id];
    const written = drawn && writeCopy(drawn);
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
