import { fail, FigureErrorCode } from "../errors";
import type { ArithmeticOperator, Span } from "../syntax/tree";
import { calculate } from "./numbers";
import type { Run } from "./run";
import { kindOf, like, sequenceOf, toNumeric, type Value } from "./values";

const JOINABLE = new Set(["text", "list", "tuple"]);

export function combine(
  operator: ArithmeticOperator,
  left: Value,
  right: Value,
  run: Run,
  at: Span,
): Value {
  const [a, b] = [toNumeric(left), toNumeric(right)];
  if (a !== null && b !== null) return calculate(operator, a, b, at);

  const [sequence, times] = typeof a === "bigint" ? [right, a] : [left, b];
  const items = JOINABLE.has(kindOf(sequence)) ? (sequenceOf(sequence) ?? []) : null;
  if (items && operator === "+" && kindOf(left) === kindOf(right)) {
    const joined = [...items, ...(sequenceOf(right) ?? [])];
    run.spend(at, joined.length);
    return like(sequence, joined);
  }
  if (items && operator === "*" && typeof times === "bigint") {
    const count = items.length && Math.max(0, Number(times));
    run.spend(at, count * items.length);
    return like(sequence, Array.from({ length: count }, () => items).flat());
  }
  return fail(at, {
    code: FigureErrorCode.CannotCombine,
    left: kindOf(left),
    right: kindOf(right),
  });
}
