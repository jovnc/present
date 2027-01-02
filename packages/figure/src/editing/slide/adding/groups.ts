import { GROUP } from "../../../language/functions";
import { wholeOf } from "../../../language/moving";
import type { FigureObject } from "../../../objects/object";
import type { Figure } from "../../../run";
import { isBinding, namesWithin } from "../../../syntax/nodes";
import { isWithin } from "../../program/blocks";
import { callAt, statementAt } from "../../program/calls";
import { createCutter } from "../../program/cut";
import { below, type Edit, edited, insertAt } from "../../program/edits";
import { freeName, makerOf, targetsAfter, widestTargets } from "../../program/names";
import { collecting } from "../../program/repeats";

export function groupObjects(figure: Figure, picked: readonly FigureObject[]): Figure | null {
  const members = new Set(picked.map((object) => wholeOf(object).id));
  const grouped = groupNamed(figure, members);
  if (grouped) return grouped;
  const named = nameObjects(figure, picked);
  return named && groupNamed(named, members);
}

function groupNamed(figure: Figure, members: ReadonlySet<number>): Figure | null {
  const { program, objects, names } = figure;
  const maker = objects
    .filter(({ id }) => members.has(id))
    .flatMap((object) => makerOf(figure, object) ?? [])
    .toSorted((one, other) => other.from - one.from)[0];
  if (!maker) return null;
  const targetsOf = targetsAfter(figure, maker);
  const targets = widestTargets(members, (id) =>
    objects[id] ? targetsOf(objects[id]).flat() : [],
  );
  if (!targets) return null;
  const paths = targets.map(({ path }) => path).join(", ");
  const line = `${freeName("group", names)} = ${GROUP}(${paths})`;
  const grouped = edited(figure, [below(program.source, maker, line)]);
  const isGrouped = grouped?.groups.some(({ objects: made }) => {
    const ids = new Set(made.map(({ id }) => id));
    return ids.symmetricDifference(members).size === 0;
  });
  return isGrouped ? grouped : null;
}

export function ungroupObjects(figure: Figure, picked: readonly FigureObject[]): Figure | null {
  const { program, groups } = figure;
  const { source, tree } = program;
  const members = new Set(picked.map(wholeOf));
  const group = groups.findLast(
    ({ isKept, objects }) => isKept && new Set(objects).symmetricDifference(members).size === 0,
  );
  const call = group && callAt(program, group.call);
  const statement = call && statementAt(program, call);
  if (!call || !statement) return null;

  const isUsed = namesWithin(statement)
    .filter(isBinding)
    .some(({ from, to }) => {
      const name = source.slice(from, to);
      const uses = namesWithin(tree.topNode).filter(
        (node) => source.slice(node.from, node.to) === name,
      );
      return uses.some((node) => !isWithin(node, statement));
    });
  const isWhole =
    call.parent?.name === "AssignStatement" || call.parent?.name === "ExpressionStatement";
  if (isWhole && !isUsed) {
    const cutter = createCutter(figure, { step: 0, seconds: 0 });
    return cutter.dropStatement(statement) ? edited(figure, cutter.edits()) : null;
  }
  const opening = call.from + GROUP.length + 1;
  return edited(figure, [
    { from: call.from, to: opening, insert: "[" },
    { from: call.to - 1, to: call.to, insert: "]" },
  ]);
}

export function nameObjects(figure: Figure, picked: readonly FigureObject[]): Figure | null {
  let named = figure;
  for (const { id } of new Set(picked.map(wholeOf))) {
    if (isNamed(named, id)) continue;
    const next = namedBy(named, id, nameMaker) ?? namedBy(named, id, collecting);
    if (!next) return null;
    named = next;
  }
  return named;
}

function namedBy(
  figure: Figure,
  id: number,
  write: (figure: Figure, object: FigureObject) => Edit[],
): Figure | null {
  const object = figure.objects[id];
  const named = object ? edited(figure, write(figure, object)) : null;
  return named && isNamed(named, id) ? named : null;
}

function isNamed(figure: Figure, id: number): boolean {
  const object = figure.objects[id];
  const maker = object && makerOf(figure, object);
  return maker ? targetsAfter(figure, maker)(object).length > 0 : false;
}

function nameMaker(figure: Figure, object: FigureObject): Edit[] {
  const maker = makerOf(figure, object);
  if (maker?.kind !== "expression") return [];
  return [insertAt(maker.from, `${freeName(object.shape.kind.toLowerCase(), figure.names)} = `)];
}
