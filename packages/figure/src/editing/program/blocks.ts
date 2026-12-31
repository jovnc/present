import type { FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import type { Program, Span, Statement } from "../../syntax/tree";

export type Spot = { block: readonly Statement[]; index: number };

export function isSpan(one: Span | undefined, other: Span | undefined): boolean {
  return one?.from === other?.from && one?.to === other?.to;
}

export function isWithin(inner: Span, outer: Span): boolean {
  return outer.from <= inner.from && inner.to <= outer.to;
}

export function isMadeIn(span: Span): (object: FigureObject) => boolean {
  return ({ made }) => isWithin(made.lines[0] ?? made.call, span);
}

export function overlaps(one: Span, other: Span): boolean {
  return one.from <= other.to && other.from <= one.to;
}

export function spotOf(
  program: Program,
  span: Span,
  isWhole: (statement: Statement) => boolean = () => false,
): Spot | null {
  let block: readonly Statement[] = program.statements;
  for (;;) {
    const index = block.findIndex((statement) => isWithin(span, statement));
    const statement = block[index];
    if (!statement) return null;
    const inner = blocksOf(statement).find((each) => each.some((one) => isWithin(span, one)));
    if (!inner || isWhole(statement)) return { block, index };
    block = inner;
  }
}

export function isCall(statement: Statement, name: string): boolean {
  if (statement.kind !== "expression" || statement.expression.kind !== "call") return false;
  const { callee } = statement.expression;
  return callee.kind === "name" && callee.name === name;
}

export function startsStep({ stepStarts }: Figure, statement: Statement): boolean {
  return (
    statement.kind !== "def" &&
    stepStarts.some((lines) => lines.some((line) => isWithin(line, statement)))
  );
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
