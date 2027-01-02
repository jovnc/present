import { type Figure, runFigure, runProgram } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isCall, isSpan } from "../program/blocks";
import { callAt, statementAt } from "../program/calls";
import type { Cutter } from "../program/cut";
import { above, applyEdits, type Edit, insertAt } from "../program/edits";
import type { Test } from "../program/repeats";

export function isShared({ stepStarts }: Figure, start: Span): boolean {
  return stepStarts.filter((lines) => isSpan(lines.at(-1), start)).length > 1;
}

export function closed(
  { program: { source }, measure }: Figure,
  edits: readonly Edit[],
): Figure | null {
  const gaps = [...source.matchAll(/\n{2,}/g)].map(([gap]) => gap.length);
  const longest = Math.max(2, ...gaps);
  const shorter = applyEdits(source, edits)
    .replaceAll(/\n{3,}/g, (gap) => gap.slice(0, longest))
    .replace(/^\n+/, "")
    .replace(/\n+$/, "\n");
  const result = runFigure(shorter, measure);
  return result.ok ? result.figure : null;
}

export function waitsOnlyIn({ program, measure }: Figure, step: number): Statement[] {
  const steps = new Map<Statement, Set<number>>();
  runProgram(program, measure, {
    onStatement: (statement, { run }) => {
      if (!isCall(statement, "wait")) return;
      const { step: now } = run.timeline.now();
      steps.set(statement, (steps.get(statement) ?? new Set()).add(now));
    },
  });
  return [...steps].flatMap(([wait, used]) => {
    const isAlone = isSpan(statementAt(program, wait) ?? undefined, wait);
    return isAlone && used.size === 1 && used.has(step) ? wait : [];
  });
}

export function unless({ program }: Figure, statement: Span, { fails }: Test): Edit {
  const { from, insert } = above(program.source, statement, `if ${fails}:`);
  return insertAt(from, `${insert}    `);
}

export function dropAnimations(
  { program }: Figure,
  cutter: Cutter,
  sources: readonly Span[],
): boolean {
  const calls = new Map(sources.map((source) => [`${source.from} ${source.to}`, source]));
  return [...calls.values()].every((source) => {
    const call = callAt(program, source);
    return call !== null && cutter.dropCall(call);
  });
}
