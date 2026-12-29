import type { Point } from "../../figure/slide";
import { type Figure, runFigure } from "../../run";
import type { Span } from "../../syntax/tree";

export type Edit = { from: number; to: number; insert: string };

function applyEdits(source: string, edits: readonly Edit[]): string {
  return edits
    .toReversed()
    .toSorted((a, b) => b.from - a.from || b.to - a.to)
    .reduce((text, { from, to, insert }) => text.slice(0, from) + insert + text.slice(to), source);
}

export function edited({ program, measure }: Figure, edits: readonly Edit[]): Figure | null {
  const result = runFigure(applyEdits(program.source, edits), measure);
  return result.ok ? result.figure : null;
}

function insertAt(at: number, insert: string): Edit {
  return { from: at, to: at, insert };
}

export function writeNumber(value: number): string {
  return String(Number(value.toFixed(3)));
}

export function writePoint({ x, y }: Point): string {
  return `(${writeNumber(x)}, ${writeNumber(y)})`;
}

function endOfLine(source: string, at: number): number {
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

function indented(text: string, indent: string): string {
  return text.replaceAll(/^(?=.)/gm, indent);
}

function indentOf(source: string, { from }: Span): string {
  const start = source.lastIndexOf("\n", from - 1) + 1;
  return /^[ \t]*/.exec(source.slice(start))?.[0] ?? "";
}
