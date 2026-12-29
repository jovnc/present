import type { Span, Statement } from "../../syntax/tree";

export function isWithin(inner: Span, outer: Span): boolean {
  return outer.from <= inner.from && inner.to <= outer.to;
}

export function overlaps(one: Span, other: Span): boolean {
  return one.from <= other.to && other.from <= one.to;
}

export function statementStartingIn(
  statements: readonly Statement[],
  line: Span,
): Statement | null {
  for (const statement of statements) {
    if (line.from <= statement.from && statement.from <= line.to) return statement;
    if (overlaps(line, statement)) {
      const inner = statementStartingIn(blocksOf(statement).flat(), line);
      if (inner) return inner;
    }
  }
  return null;
}

function blocksOf(statement: Statement): Statement[][] {
  if (!("body" in statement)) return [];
  return "otherwise" in statement ? [statement.body, statement.otherwise] : [statement.body];
}
