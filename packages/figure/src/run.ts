import { fail, Failure, type FigureError, FigureErrorCode } from "./errors";
import { executeAll } from "./language/execute";
import { builtins } from "./language/functions";
import type { Run } from "./language/run";
import { scopeInside } from "./language/scope";
import type { Value } from "./language/values";
import { parseProgram } from "./syntax/parse";
import type { Program } from "./syntax/tree";

const MOST_WORK = 200_000;

export type Figure = { names: ReadonlyMap<string, Value> };

export type FigureResult = { ok: true; figure: Figure } | { ok: false; error: FigureError };

export function runFigure(source: string): FigureResult {
  try {
    return { ok: true, figure: runProgram(parseProgram(source)) };
  } catch (thrown) {
    if (thrown instanceof Failure) return { ok: false, error: thrown.error };
    if (thrown instanceof RangeError) {
      const error = { code: FigureErrorCode.CallsTooDeep, from: 0, to: source.length } as const;
      return { ok: false, error };
    }
    throw thrown;
  }
}

function runProgram(program: Program): Figure {
  let left = MOST_WORK;
  const run: Run = {
    depth: 0,
    spend: (at, cost = 1) => {
      left -= cost;
      if (left < 0) fail(at, { code: FigureErrorCode.RunsTooLong });
    },
  };
  const scope = scopeInside({ names: builtins(run), outer: null, run });
  executeAll(program.statements, scope);
  return { names: scope.names };
}
