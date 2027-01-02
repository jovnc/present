import { parser } from "@lezer/python";

import { frameAt } from "../../../animation/frame";
import { joinedBy, wholeOf } from "../../../language/moving";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { isBinding, isSettingName, namesWithin } from "../../../syntax/nodes";
import type { Span } from "../../../syntax/tree";
import { isWithin } from "../../program/blocks";
import { applyEdits } from "../../program/edits";
import { freeName } from "../../program/names";
import { writeCopy } from "../../program/write";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { type Addition, addLines, objectsMadeIn } from "./insert";

const APART: Point = { x: 3, y: 3 };

export function copyObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  into = figure,
): string {
  const wholes = new Set(picked.map(wholeOf));
  const { lines, copied, isSetAlike } = linesMaking(figure, wholes);
  const others = [...wholes].filter((object) => !copied.has(object));
  const written = [...lines, ...writtenOut(figure, others, moment)].join("\n");
  const step = into === figure ? moment.step : 0;
  const added = lines.length > 0 ? placed(into, written, step) : null;
  const canMove = lines.length === 0 || (added && movedApart(added, step, APART));
  return canMove && isSetAlike ? written : writtenOut(figure, [...wholes], moment).join("\n");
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
  const isSetAlike = [...copied].every(({ settings }) =>
    settings.every(({ lines: [line] }) => line && kept.some((each) => isWithin(line, each))),
  );
  const lines = kept.map(({ from, to }) => program.source.slice(from, to));
  return { lines, copied, isSetAlike };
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
