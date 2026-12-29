import { fail, Failure, type FigureError, FigureErrorCode } from "./errors";
import type { Measure } from "./figure/boxes";
import type { FigureObject } from "./figure/object";
import { createTimeline } from "./figure/timeline";
import { executeAll } from "./language/execute";
import { builtins } from "./language/functions";
import type { Run } from "./language/run";
import { scopeInside } from "./language/scope";
import type { Value } from "./language/values";
import { parseProgram } from "./syntax/parse";
import type { Program, Span } from "./syntax/tree";

const MOST_WORK = 200_000;

export type Figure = {
  program: Program;
  measure: Measure;
  objects: readonly FigureObject[];
  stepLengths: readonly number[];
  stepStarts: readonly (readonly Span[])[];
  names: ReadonlyMap<string, Value>;
  builtins: ReadonlyMap<string, Value>;
};

export type FigureResult = { ok: true; figure: Figure } | { ok: false; error: FigureError };

export function runFigure(source: string, measure: Measure): FigureResult {
  try {
    return { ok: true, figure: runProgram(parseProgram(source), measure) };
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

function runProgram(program: Program, measure: Measure): Figure {
  let left = MOST_WORK;
  const calls: Run["calls"] = [];
  const timeline = createTimeline(calls);
  const run: Run = {
    measure,
    timeline,
    objects: [],
    calls,
    statement: { from: 0, to: 0 },
    spend: (at, cost = 1) => {
      left -= cost;
      if (left < 0) fail(at, { code: FigureErrorCode.RunsTooLong });
    },
  };
  const provided = builtins(run);
  const scope = scopeInside({ names: provided, outer: null, run });
  executeAll(program.statements, scope);
  const { stepLengths, stepStarts } = timeline;
  return {
    program,
    measure,
    objects: run.objects,
    stepLengths,
    stepStarts,
    names: scope.names,
    builtins: provided,
  };
}
