import type { Figure } from "../../run";
import type { Program, Span, Statement } from "../../syntax/tree";
import { isCall, isWithin, spotOf, startsStep } from "../program/blocks";
import { endOfLine } from "../program/edits";
import { type Play, turnsOf } from "./plays";
import { delayOf } from "./times";

export type Part = {
  place: number;
  lines: readonly Span[];
  turns: readonly Play[];
  start: number;
  end: number;
  isFree: boolean;
  blockStart: number | null;
};

type Unit = {
  parts: readonly Part[];
  lines: Span;
  comments: Span | null;
  pauses: readonly Span[];
  gap: number;
};

export type LineUp = {
  program: Program;
  units: readonly Unit[];
  start: number;
  end: number;
  rest: { pauses: readonly Span[]; seconds: number };
  span: Span;
};

export function lineUpOf(figure: Figure, call: Span, step: number): LineUp | null {
  const { program } = figure;
  const { source } = program;
  const isBoundary = (statement: Statement) => startsStep(figure, statement);
  const isWhole = (statement: Statement) => statement.kind !== "def" && !isBoundary(statement);
  const spot = spotOf(program, call, isWhole);
  if (!spot) return null;
  const { block, index } = spot;
  const first = block.slice(0, index).findLastIndex(isBoundary) + 1;
  const next = block.slice(first).findIndex(isBoundary);
  const statements = block.slice(first, next < 0 ? undefined : first + next);
  const before = block[first - 1];
  const lines = linesOf(source, statements, before && endOf(source, before) + 1);
  const [top, bottom] = [lines?.[0], lines?.at(-1)];
  if (!lines || !top || !bottom) return null;

  const turns = turnsOf(figure).filter((turn) => turn.step === step);
  const isAtStart = before ? isCall(before, "step") : block === program.statements;
  const start = isAtStart ? 0 : startIn(program, statements, turns);
  const units: Unit[] = [];
  let [now, waited, place] = [start, 0, 0];
  let pauses: Span[] = [];
  for (const [position, statement] of statements.entries()) {
    const span = lines[position] ?? top;
    const seconds = secondsOf(statement);
    if (seconds !== null) {
      pauses.push(span);
      waited += seconds;
      continue;
    }
    const read = partsOf(program, statement, span, turns);
    const [begins, ends] = extentOf(read) ?? [now + waited, now + waited];
    const parts = read.map((part) => ({
      ...part,
      place: place++,
      ...(isQuiet(part) && { start: begins, end: begins }),
    }));
    const header = source.slice(0, statement.from).lastIndexOf("\n");
    const isBlock = parts.every(({ lines: [own] }) => own !== span) && header > span.from;
    const comments = isBlock ? { from: span.from, to: header } : null;
    units.push({ parts, lines: span, comments, pauses, gap: begins - now });
    [now, waited, pauses] = [ends, 0, []];
  }
  const span = { from: top.from, to: bottom.to };
  return { program, units, start, end: now, rest: { pauses, seconds: waited }, span };
}

function partsOf(
  program: Program,
  statement: Statement,
  span: Span,
  turns: readonly Play[],
): Part[] {
  const whole = partOf(program, statement, span, turns);
  const { source } = program;
  const inner =
    statement.kind === "with" && !isQuiet(whole)
      ? linesOf(source, statement.body, endOfLine(source, statement.context.to) + 1)
      : null;
  if (statement.kind !== "with" || !inner) return [whole];
  const parts: Part[] = [];
  let above: Span[] = [];
  for (const [index, each] of statement.body.entries()) {
    const part = partOf(program, each, inner[index] ?? span, turns);
    above.push(...part.lines);
    if (isQuiet(part)) continue;
    parts.push({ ...part, lines: above });
    above = [];
  }
  const start = startOf(program, parts);
  return parts.map((part, index) => ({
    ...part,
    lines: index === parts.length - 1 ? [...part.lines, ...above] : part.lines,
    blockStart: part.isFree ? null : start,
  }));
}

function partOf(program: Program, statement: Statement, span: Span, all: readonly Play[]): Part {
  const turns = all.filter(({ source }) => isWithin(source, statement));
  const calls = new Set(turns.map(({ source: { from, to } }) => `${from} ${to}`));
  const isPlain = !("body" in statement) || turns.length === 1;
  return {
    place: 0,
    lines: [span],
    turns,
    start: Math.min(...turns.map(({ start }) => start)),
    end: Math.max(...turns.map(({ end }) => end)),
    isFree:
      isPlain &&
      calls.size === turns.length &&
      turns.every((turn) => delayOf(program, turn) !== null),
    blockStart: null,
  };
}

function startIn(program: Program, statements: readonly Statement[], turns: readonly Play[]) {
  let waited = 0;
  for (const statement of statements) {
    waited += secondsOf(statement) ?? 0;
    const parts = partsOf(program, statement, statement, turns).filter((part) => !isQuiet(part));
    if (parts.length > 0) return startOf(program, parts) - waited;
  }
  return 0;
}

function startOf(program: Program, parts: readonly Part[]): number {
  const starts = parts.flatMap(({ isFree, turns: [first] }) =>
    isFree && first ? first.start - (delayOf(program, first) ?? 0) : [],
  );
  return Math.min(...(starts.length > 0 ? starts : parts.map(({ start }) => start)));
}

function linesOf(source: string, statements: readonly Statement[], from?: number): Span[] | null {
  const lines: Span[] = [];
  let start = from;
  for (const statement of statements) {
    const line = source.lastIndexOf("\n", statement.from - 1) + 1;
    start ??= line;
    if (line < start || source.slice(line, statement.from).trim() !== "") return null;
    const to = endOf(source, statement);
    lines.push({ from: start, to });
    start = to + 1;
  }
  return lines;
}

function endOf(source: string, { from, to }: Span): number {
  return endOfLine(source, from + source.slice(from, to).trimEnd().length);
}

function secondsOf(statement: Statement): number | null {
  if (statement.kind !== "expression" || !isCall(statement, "wait")) return null;
  const { expression } = statement;
  if (expression.kind !== "call") return null;
  const seconds = expression.positional[0] ?? expression.named[0]?.value;
  if (!seconds) return 1;
  return seconds.kind === "number" ? Number(seconds.value) : null;
}

export function isQuiet({ turns }: Part): boolean {
  return turns.length === 0;
}

export function extentOf(parts: readonly Part[]): [number, number] | null {
  const timed = parts.filter((part) => !isQuiet(part));
  if (timed.length === 0) return null;
  return [Math.min(...timed.map(({ start }) => start)), Math.max(...timed.map(({ end }) => end))];
}
