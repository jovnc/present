import type { SyntaxNode } from "@lezer/common";

import { fail, FigureErrorCode } from "../errors";
import { childrenOf, only, type Reading, split, textOf } from "./nodes";
import { ARITHMETIC, COMPARISONS, type Expression } from "./tree";

type Read = (node: SyntaxNode) => Expression;

const SIGNS = new Set(["ArithOp", "BitOp", "CompareOp", "not", "in", "is"]);

export function readOperators(reading: Reading, node: SyntaxNode, read: Read): Expression {
  const logic = logicIn(node);
  if (logic.length > 1) return readLogic(logic, node, read);

  const parts = childrenOf(node);
  const signs = parts.filter(({ name }) => SIGNS.has(name));
  const sign = signs.map((part) => textOf(reading, part)).join(" ");
  const comparison = COMPARISONS.find((each) => each === sign);
  const operator = ARITHMETIC.find((each) => each === sign);
  if (!comparison && !operator) {
    return fail(only(signs[0], node), { code: FigureErrorCode.NotSupported, construct: sign });
  }

  const operands = parts.filter((part) => !signs.includes(part));
  const misplaced = comparison && operands[1]?.getChild("not");
  if (misplaced) return fail(misplaced, { code: FigureErrorCode.NotValidHere });
  const span = { from: node.from, to: node.to };
  const [first, second] = operands.map(read);
  if (!first) return fail(node, { code: FigureErrorCode.NotValidHere });
  if (comparison && second) {
    const isChain = first.kind === "comparison" && operands[0]?.name === node.name;
    const [start, before] = isChain ? [first.first, first.rest] : [first, []];
    const rest = [...before, { operator: comparison, operand: second }];
    return { kind: "comparison", first: start, rest, ...span };
  }
  if (operator && second)
    return { kind: "arithmetic", operator, left: first, right: second, ...span };
  const isLiteral = first.kind === "number" && operands[0]?.name !== "ParenthesizedExpression";
  if (sign === "-" && isLiteral) {
    first.value = -first.value;
    first.from = node.from;
    return first;
  }
  return { kind: sign === "-" ? "negative" : "positive", operand: first, ...span };
}

function logicIn(node: SyntaxNode): SyntaxNode[] {
  const parts = childrenOf(node);
  const [first, second] = parts;
  const isLogic = first?.name === "not" || second?.name === "and" || second?.name === "or";
  return isLogic ? parts.flatMap(logicIn) : [node];
}

function readLogic(nodes: SyntaxNode[], place: SyntaxNode, read: Read): Expression {
  for (const kind of ["or", "and"] as const) {
    const parts = split(nodes, ({ name }) => name === kind);
    if (parts.length === 1) continue;
    return parts
      .map((part) => readLogic(part, place, read))
      .reduce((left, right) => ({ kind, left, right, from: left.from, to: right.to }));
  }
  const [first, ...rest] = nodes;
  if (first?.name !== "not") return read(only(first, place));
  const operand = readLogic(rest, place, read);
  return { kind: "not", operand, from: first.from, to: operand.to };
}
