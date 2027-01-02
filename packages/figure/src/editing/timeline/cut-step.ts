import { type Figure, runFigure, runProgram } from "../../run";
import type { Span, Statement } from "../../syntax/tree";
import { isCall, isSpan } from "../program/blocks";
import { callAt, statementAt } from "../program/calls";
import type { Cutter } from "../program/cut";
import { above, applyEdits, type Edit, insertAt } from "../program/edits";
import { NO_PAGE_MOVES } from "../program/pages";
import type { Test } from "../program/repeats";

export function isShared({ stepStarts }: Figure, start: Span): boolean {
  return stepStarts.filter((lines) => isSpan(lines.at(-1), start)).length > 1;
}

export function startOf({ stepStarts }: Figure, step: number): Span | null {
  const others = stepStarts.toSpliced(step - 1, 1).flat();
  return stepStarts[step - 1]?.find((line) => !others.some((other) => isSpan(other, line))) ?? null;
}

export function closed(
  { program: { source }, measure }: Figure,
  edits: readonly Edit[],
): Figure | null {
  const gaps = [...source.matchAll(/\n{2,}/g)].map(([gap]) => gap.length);
  const longest = Math.max(2, ...gaps);
  const shorter = applyEdits(source, merged(edits))
    .replaceAll(/\n{3,}/g, (gap) => gap.slice(0, longest))
    .replace(/^\n+/, "")
    .replace(/\n+$/, "\n");
  const result = runFigure(shorter, measure);
  return result.ok ? result.figure : null;
}

function merged(edits: readonly Edit[]): Edit[] {
  const [cuts, others] = [edits.filter(isCut), edits.filter((edit) => !isCut(edit))];
  const apart: Edit[] = [];
  for (const cut of cuts.toSorted((one, other) => one.from - other.from)) {
    const last = apart.at(-1);
    if (!last || cut.from > last.to) apart.push(cut);
    else apart[apart.length - 1] = { ...last, to: Math.max(last.to, cut.to) };
  }
  return [...apart, ...others];
}

function isCut({ insert }: Edit): boolean {
  return insert === "";
}

export function onlyRunIn({ program, measure }: Figure, step: number): Statement[] {
  const steps = new Map<Statement, Set<number>>();
  runProgram(program, measure, {
    onStatement: (statement, { run }) => {
      const { step: now } = run.timeline.now();
      steps.set(statement, (steps.get(statement) ?? new Set()).add(now));
    },
  });
  return [...steps].flatMap(([statement, used]) =>
    used.size === 1 && used.has(step) ? statement : [],
  );
}

export function waitsAmong({ program }: Figure, statements: readonly Statement[]): Statement[] {
  return statements.filter(
    (statement) =>
      isCall(statement, "wait") && isSpan(statementAt(program, statement) ?? undefined, statement),
  );
}

export function unless({ program }: Figure, statement: Span, { fails }: Test): Edit {
  const { from, insert } = above(program.source, statement, `if ${fails}:`);
  return insertAt(from, `${insert}    `);
}

export function dropCalls({ program }: Figure, cutter: Cutter, calls: readonly Span[]): boolean {
  return calls.every((span) => {
    const call = callAt(program, span);
    if (!call) return false;
    return call.firstChild?.name === "MemberExpression" ? cutter.dropCall(call) : cutter.drop(call);
  });
}

export function dropPageMoves(figure: Figure, cutter: Cutter, step: number): boolean {
  const { program, pageMoves } = figure;
  const { entering, camera } = pageMoves[step] ?? NO_PAGE_MOVES;
  const next = pageMoves[step + 1];
  const isLeft = entering !== null && (!next || next.entering !== null);
  const isElsewhere = pageMoves.some(
    (moves, index) => index !== step && moves.entering?.page === entering?.page,
  );
  if (isLeft && !isElsewhere) {
    const call = callAt(program, entering.page.made.call);
    return call !== null && cutter.drop(call);
  }
  const isCameraLeft = !next || next.entering !== null || next.camera !== null;
  const left = [isLeft ? entering : [], (isCameraLeft && camera) || []].flat();
  return dropCalls(
    figure,
    cutter,
    left.map(({ source }) => source),
  );
}
