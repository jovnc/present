import type { Point } from "../../objects/slide";
import { type Budget, type Figure, runFigure } from "../../run";
import type { Span } from "../../syntax/tree";

export type Edit = { from: number; to: number; insert: string };

export function applyEdits(source: string, edits: readonly Edit[]): string {
  return edits
    .toReversed()
    .toSorted((a, b) => b.from - a.from || b.to - a.to)
    .reduce((text, { from, to, insert }) => text.slice(0, from) + insert + text.slice(to), source);
}

export function edited(
  { program, measure }: Figure,
  edits: readonly Edit[],
  budget?: Budget,
): Figure | null {
  const result = runFigure(applyEdits(program.source, edits), measure, budget);
  return result.ok ? result.figure : null;
}

export function distinct(edits: readonly Edit[]): Edit[] {
  return [...new Map(edits.map((edit) => [JSON.stringify(edit), edit])).values()];
}

export function insertAt(at: number, insert: string): Edit {
  return { from: at, to: at, insert };
}

export function writeNumber(value: number): string {
  return String(Number(value.toFixed(3)));
}

export function writePoint({ x, y }: Point): string {
  return `(${writeNumber(x)}, ${writeNumber(y)})`;
}

export function endOfLine(source: string, at: number): number {
  const end = source.indexOf("\n", at);
  return end < 0 ? source.length : end;
}

export function below(source: string, statement: Span, text: string): Edit {
  const indent = indentOf(source, statement);
  return insertAt(endOfLine(source, statement.to), `\n${indented(text, indent)}`);
}

export function above(source: string, statement: Span, text: string): Edit {
  const indent = indentOf(source, statement);
  return insertAt(statement.from, `${indented(text, indent).trimStart()}\n${indent}`);
}

export function atEnd(source: string, text: string): Edit {
  const start = source === "" || source.endsWith("\n") ? "" : "\n";
  return insertAt(source.length, `${start}${text}\n`);
}

export function indented(text: string, indent: string): string {
  return text.replaceAll(/^(?=.)/gm, indent);
}

export function withoutItem(items: readonly Span[], item: Span): Edit {
  const index = items.findIndex(({ from }) => from === item.from);
  const [previous, next] = [items[index - 1], items[index + 1]];
  if (previous) return { from: previous.to, to: item.to, insert: "" };
  return { from: item.from, to: next?.from ?? item.to, insert: "" };
}

export function linesWithout(source: string, removed: readonly Span[]): Edit[] {
  const edits: Edit[] = [];
  for (const span of removed.toSorted((one, other) => one.from - other.from)) {
    const lines = wholeLines(source, span);
    const isNext = edits.at(-1)?.to === lines.from;
    const from = (isNext ? edits.pop() : lines)?.from ?? lines.from;
    edits.push(closeGap(source, { ...lines, from }));
  }
  return edits;
}

function closeGap(source: string, lines: Edit): Edit {
  const { from, to } = lines;
  const isWhole = to === source.length || source[to - 1] === "\n";
  const isAfterGap = from === 0 || source.slice(0, from).endsWith("\n\n");
  if (!isWhole || !isAfterGap) return lines;
  if (source[to] === "\n") return { ...lines, to: to + 1 };
  return to === source.length && from > 0 ? { ...lines, from: from - 1 } : lines;
}

function wholeLines(source: string, { from, to }: Span): Edit {
  const end = from + source.slice(from, to).trimEnd().length;
  const start = source.lastIndexOf("\n", from - 1) + 1;
  const isAlone = source.slice(start, from).trim() === "";
  const rest = source.slice(end, endOfLine(source, end)).trim();
  if (!isAlone || (rest !== "" && !rest.startsWith("#"))) return { from, to: end, insert: "" };
  return { from: start, to: Math.min(source.length, endOfLine(source, end) + 1), insert: "" };
}

function indentOf(source: string, { from }: Span): string {
  const start = source.lastIndexOf("\n", from - 1) + 1;
  return /^[ \t]*/.exec(source.slice(start))?.[0] ?? "";
}
