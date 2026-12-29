import type { SyntaxNode } from "@lezer/common";

import { childrenOf, split } from "../../syntax/nodes";
import type { Program, Span } from "../../syntax/tree";
import { isSpan } from "./blocks";

type Argument = Span & { name: string | null; value: SyntaxNode };

export const LINE_ENDS = ["at", "to"] as const;
export const TIMES = new Set(["duration", "delay", "lag"]);

export function callAt({ tree }: Program, call: Span): SyntaxNode | null {
  let node: SyntaxNode | null = tree.resolveInner(call.from, 1);
  while (node && !(node.name === "CallExpression" && isSpan(node, call))) node = node.parent;
  return node;
}

export function statementAt({ tree }: Program, { from }: Span): SyntaxNode | null {
  let node: SyntaxNode | null = tree.resolveInner(from, 1);
  while (node && node.parent?.name !== "Body" && node.parent?.name !== "Script") node = node.parent;
  return node;
}

export function argumentsOf({ source }: Program, call: SyntaxNode): Argument[] {
  const list = call.getChild("ArgList");
  if (!list) return [];
  const groups = split(childrenOf(list).slice(1, -1), ({ name }) => name === ",");
  return groups.flatMap(([first, operator, value]) => {
    if (!first) return [];
    if (operator?.name !== "AssignOp" || !value) {
      return { name: null, value: first, from: first.from, to: first.to };
    }
    const name = source.slice(first.from, first.to);
    return { name, value, from: first.from, to: value.to };
  });
}

export function argumentOf(
  program: Program,
  call: Span,
  name: string,
  order: readonly string[],
): Argument | null {
  const node = callAt(program, call);
  const given = node ? argumentsOf(program, node) : [];
  return given.find((each, index) => (each.name ?? order[index]) === name) ?? null;
}
