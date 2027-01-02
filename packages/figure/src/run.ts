import { createTimeline, type Timeline } from "./animation/timeline";
import { fail, Failure, type FigureError, FigureErrorCode } from "./errors";
import { isPlacement } from "./language/catalogue";
import { executeAll } from "./language/execute";
import { builtins } from "./language/functions";
import { objectsIn } from "./language/members";
import { type PageMoves, pageMovesIn } from "./language/pages";
import type { Run } from "./language/run";
import { scopeInside } from "./language/scope";
import type { Numeric, Value } from "./language/values";
import type { Measure } from "./objects/boxes";
import type { FigureObject } from "./objects/object";
import { parseProgram } from "./syntax/parse";
import type { Program, Span } from "./syntax/tree";

export const MOST_WORK = 200_000;

type Group = { objects: readonly FigureObject[]; call: Span; isKept: boolean };

export type Figure = {
  program: Program;
  measure: Measure;
  objects: readonly FigureObject[];
  groups: readonly Group[];
  stepLengths: readonly number[];
  stepStarts: readonly (readonly Span[])[];
  waits: Readonly<Timeline["waits"]>;
  pageMoves: readonly PageMoves[];
  names: ReadonlyMap<string, Value>;
  builtins: ReadonlyMap<string, Value>;
  work: number;
};

export type FigureResult = { ok: true; figure: Figure } | { ok: false; error: FigureError };

export type Budget = { left: number };

export function runFigure(
  source: string,
  measure: Measure,
  budget: Budget = { left: MOST_WORK },
): FigureResult {
  try {
    return { ok: true, figure: runProgram(parseProgram(source), measure, { budget }) };
  } catch (thrown) {
    if (thrown instanceof Failure) return { ok: false, error: thrown.error };
    if (thrown instanceof RangeError) {
      const error = { code: FigureErrorCode.CallsTooDeep, from: 0, to: source.length } as const;
      return { ok: false, error };
    }
    throw thrown;
  }
}

export function blankFigure(measure: Measure): Figure {
  return runProgram(parseProgram(""), measure);
}

type Options = {
  overrides?: ReadonlyMap<number, Numeric>;
  budget?: Budget;
  lastStep?: number;
  onStatement?: Run["onStatement"];
};

export function runProgram(
  program: Program,
  measure: Measure,
  {
    overrides = new Map(),
    budget = { left: MOST_WORK },
    lastStep = Infinity,
    onStatement = () => {},
  }: Options = {},
): Figure {
  const most = budget.left;
  const calls: Run["calls"] = [];
  const timeline = createTimeline(calls);
  const run: Run = {
    measure,
    overrides,
    timeline: {
      ...timeline,
      startStep: (lines) => {
        if (timeline.stepLengths.length > lastStep) throw new ReachedLastStep();
        timeline.startStep(lines);
      },
    },
    objects: [],
    groups: [],
    pageCalls: [],
    calls,
    statement: { from: 0, to: 0 },
    spend: (at, cost = 1) => {
      budget.left -= cost;
      if (budget.left < 0) fail(at, { code: FigureErrorCode.RunsTooLong });
    },
    onStatement,
  };
  const provided = builtins(run);
  const scope = scopeInside({ names: provided, outer: null, run });
  let isWhole = true;
  try {
    executeAll(program.statements, scope);
  } catch (error) {
    if (!(error instanceof ReachedLastStep)) throw error;
    isWhole = false;
  }
  const { stepLengths, stepStarts, waits } = timeline;
  return {
    program,
    measure,
    objects: run.objects,
    groups: run.groups.map(({ members, call }) => ({
      objects: objectsIn([...members]) ?? [],
      call,
      isKept: isKept(program, call),
    })),
    stepLengths,
    stepStarts,
    waits,
    pageMoves: isWhole ? pageMovesIn(run.pageCalls, stepLengths.length) : [],
    names: scope.names,
    builtins: provided,
    work: most - budget.left,
  };
}

function isKept({ source, tree }: Program, { from }: Span): boolean {
  let node = tree.resolveInner(from, 1);
  while (node.parent && !node.name.endsWith("Statement")) {
    const member = node.name === "MemberExpression" ? node.getChild("PropertyName") : null;
    if (member && isPlacement(source.slice(member.from, member.to))) return true;
    node = node.parent;
    const isHandedOver = node.name === "ArgList";
    if (isHandedOver && node.parent?.firstChild?.name === "MemberExpression") return true;
  }
  return node.name !== "ExpressionStatement";
}

class ReachedLastStep extends Error {}
