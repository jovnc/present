import type { SyntaxNode } from "@lezer/common";

import { frameAt } from "../../../animation/frame";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import { labelsOf } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import { ObjectKind } from "../../../objects/shape";
import type { Figure } from "../../../run";
import { isBinding, itemsOf, namesWithin } from "../../../syntax/nodes";
import type { Span } from "../../../syntax/tree";
import { argumentOf, withArgument, withoutArgument } from "../../program/calls";
import { type Edit, edited, insertAt, withoutItem } from "../../program/edits";
import { valuesOf, writeValue } from "../../program/write";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { changeSetting } from "./settings";

export type Changed = { figure: Figure; object: FigureObject; others: number };

export enum LineKind {
  Rows = "rows",
  Columns = "columns",
}

const LISTS = new Set(["ArrayExpression", "TupleExpression"]);
const PLAIN = new Set(["Number", "UnaryExpression"]);
const NEW_CELL = '""';

export type DataRow = { label: string; value: number };

export function changeRows(
  figure: Figure,
  chart: FigureObject,
  moment: Moment,
  rows: readonly DataRow[],
  isRename: boolean,
): Changed | null {
  const values = rows.map(({ value }) => value);
  const valued = changeValues(figure, chart, moment, values);
  if (!valued) return null;
  const labels = rows.map(({ label }) => label);
  const [count, before] = [valuesOf(chart)?.length ?? 0, labelsOf(chart)];
  const areLabels = (held: readonly string[]) =>
    labels.every((label, index) => label === (held[index] ?? ""));
  if (rows.length === count && areLabels(before)) return valued;
  const given = argumentOf(figure.program, chart.made.call, "labels", [])?.value;
  const isWritten =
    given !== undefined &&
    LISTS.has(given.name) &&
    itemsOf(given).every(({ name }) => name === "String");
  const isCut = isWritten && rows.length < Math.min(count, before.length);
  const isSame = areLabels(labelsOf(valued.object));
  if (isSame && !isCut) return valued;
  const labelled = changeLabels(valued.figure, valued.object, labels, isRename);
  if (isSame && labelled?.others !== 0) return valued;
  return labelled && { ...labelled, others: Math.max(valued.others, labelled.others) };
}

export function changeValues(
  figure: Figure,
  chart: FigureObject,
  moment: Moment,
  values: readonly number[],
): Changed | null {
  const held = valuesOf(chart) ?? [];
  if (held.join() === values.join()) return { figure, object: chart, others: 0 };
  const list = listGiven(figure, chart, "values");
  if (!list) return null;
  const items = itemsOf(list);
  const isInPlace = [items, held].every(({ length }) => length === values.length);
  const replaced = isInPlace ? items.filter((_, index) => values[index] !== held[index]) : items;
  if (!replaced.every(({ name }) => PLAIN.has(name))) return null;
  const edits = (isInPlace ? replaced : [list]).map((node) => ({
    from: node.from,
    to: node.to,
    insert: writeValue("numbers", isInPlace ? values[items.indexOf(node)] : values),
  }));
  const changed = changedBy(figure, chart, edits);
  if (!changed || valuesOf(changed.object)?.join() !== values.join()) return null;
  if (!("width" in chart.shape)) return changed;
  const { width } = chart.shape;
  const kept = changeSetting(changed.figure, [changed.object], moment, "width", width);
  const object = kept?.figure.objects[changed.object.id];
  return kept && object ? { ...changed, figure: kept.figure, object } : changed;
}

export function addLine(
  figure: Figure,
  table: FigureObject,
  moment: Moment,
  kind: LineKind,
  after: number,
): Changed | null {
  return changeLines(figure, table, moment, kind, 1, (list, rows) => {
    if (kind === LineKind.Columns)
      return rows.map((row) => insertedAfter(figure, row, after, NEW_CELL));
    const cells = itemsOf(rows[0] ?? list).map(() => NEW_CELL);
    return [insertedAfter(figure, list, after, `[${cells.join(", ")}]`)];
  });
}

export function removeLine(
  figure: Figure,
  table: FigureObject,
  moment: Moment,
  kind: LineKind,
  index: number,
): Changed | null {
  return changeLines(figure, table, moment, kind, -1, (list, rows) =>
    (kind === LineKind.Rows ? [list] : rows).map((each) => cutFrom(each, index)),
  );
}

function changeLabels(
  figure: Figure,
  chart: FigureObject,
  labels: readonly string[],
  inShared: boolean,
): Changed | null {
  const { program } = figure;
  const { call } = chart.made;
  const shown = labels.slice(0, valuesOf(chart)?.length);
  const used = shown.slice(0, shown.findLastIndex((label) => label !== "") + 1);
  const given = argumentOf(program, call, "labels", []);
  if (used.length === 0) {
    return changedBy(figure, chart, given ? [withoutArgument(program, call, given)] : []);
  }
  const written = writeValue("labels", used);
  if (!given) return changedBy(figure, chart, [withArgument(program, call, "labels", written)]);
  const list = inShared ? listGiven(figure, chart, "labels") : given.value;
  const edits = list ? [{ from: list.from, to: list.to, insert: written }] : [];
  const changed = changedBy(figure, chart, edits);
  const now = changed && labelsOf(changed.object);
  return JSON.stringify(now) === JSON.stringify(used) ? changed : null;
}

function changeLines(
  figure: Figure,
  table: FigureObject,
  moment: Moment,
  kind: LineKind,
  by: number,
  write: (list: SyntaxNode, rows: SyntaxNode[]) => (Edit | null)[],
): Changed | null {
  const list = listGiven(figure, table, "rows");
  const rows = list ? itemsOf(list) : [];
  if (!list || !rows.every(({ name }) => LISTS.has(name))) return null;
  const edits = write(list, rows).filter((edit) => edit !== null);
  const changed = changedBy(figure, table, edits);
  const countOf = ({ shape }: FigureObject) => (shape.kind === ObjectKind.Table ? shape[kind] : 0);
  if (!changed || countOf(changed.object) !== countOf(table) + by) return null;
  const topOf = (each: Figure, { id }: FigureObject) => {
    const { y, height } = frameAt(each, moment)[id]?.box ?? { y: 0, height: 0 };
    return y - height / 2;
  };
  const lower = topOf(figure, table) - topOf(changed.figure, changed.object);
  const plan = planMoves(changed.figure, [changed.object], moment);
  const kept = plan.ok ? dropAt(plan.moves, { x: 0, y: Math.round(lower * 10) / 10 }) : null;
  const object = kept?.figure.objects[changed.object.id];
  return kept && object ? { ...changed, figure: kept.figure, object } : changed;
}

function insertedAfter({ program }: Figure, list: SyntaxNode, index: number, written: string) {
  const items = itemsOf(list);
  const [item, next] = [items[index], items[index + 1]];
  const [one, other] = next ? [item, next] : [items[index - 1], item];
  const between = one && other ? program.source.slice(one.to, other.from) : ", ";
  return item ? insertAt(item.to, `${between}${written}`) : null;
}

function cutFrom(list: SyntaxNode, index: number): Edit | null {
  const items = itemsOf(list);
  const item = items[index];
  return item && items.length > 1 ? withoutItem(items, item) : null;
}

function changedBy(figure: Figure, object: FigureObject, edits: readonly Edit[]): Changed | null {
  const next = edits.length > 0 ? edited(figure, edits) : null;
  if (!next) return null;
  const twinOf = (each: FigureObject) => alike(next, each)[alike(figure, each).indexOf(each)];
  const same = twinOf(object);
  const others = figure.objects.filter((each) => {
    if ("chart" in each.shape || each === object) return false;
    const twin = twinOf(each);
    return !twin || dataOf(each) !== dataOf(twin);
  });
  return same ? { figure: next, object: same, others: others.length } : null;
}

function alike({ objects }: Figure, { shape }: FigureObject): FigureObject[] {
  return objects.filter((each) => each.shape.kind === shape.kind);
}

function dataOf(chart: FigureObject): string {
  return JSON.stringify([valuesOf(chart), labelsOf(chart), chart.parts.length]);
}

function listGiven(
  { program }: Figure,
  { shape, made }: FigureObject,
  name: string,
): SyntaxNode | null {
  if (!isMakeable(shape.kind)) return null;
  const given = argumentOf(program, made.call, name, Object.keys(OBJECTS[shape.kind]))?.value;
  if (!given || given.name !== "VariableName") return given && LISTS.has(given.name) ? given : null;
  const textOf = ({ from, to }: Span) => program.source.slice(from, to);
  const lists = namesWithin(program.tree.topNode).flatMap((node) => {
    const value = node.parent?.lastChild;
    const isGiven = isBinding(node) && textOf(node) === textOf(given) && node.to < given.from;
    return isGiven && value && LISTS.has(value.name) ? value : [];
  });
  return lists.at(-1) ?? null;
}
