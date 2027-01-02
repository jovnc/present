import type { SyntaxNode } from "@lezer/common";

import { childrenOf, namesWithin, split } from "../../syntax/nodes";
import type { NumberLiteral, Program, Span } from "../../syntax/tree";
import { isSpan } from "./blocks";
import { type Edit, insertAt, withoutItem } from "./edits";

export type Argument = Span & { name: string | null; value: SyntaxNode };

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

export function withoutArgument(program: Program, call: Span, argument: Argument): Edit {
  const node = callAt(program, call);
  return withoutItem(node ? argumentsOf(program, node) : [], argument);
}

export function withWords(program: Program, call: Span, written: string): Edit {
  const node = callAt(program, call);
  const [first] = node ? argumentsOf(program, node) : [];
  return insertAt(first?.from ?? call.to - 1, first ? `${written}, ` : written);
}

export function withArgument(program: Program, call: Span, name: string, written: string): Edit {
  let last = callAt(program, call)?.getChild("ArgList")?.lastChild?.prevSibling;
  while (last?.name === "Comment") last = last.prevSibling;
  const separator = last?.name === "(" ? "" : last?.name === "," ? " " : ", ";
  return insertAt(last?.to ?? call.to - 1, `${separator}${name}=${written}`);
}

export function numbersToChange({ source, tree, numbers }: Program): NumberLiteral[] {
  const endsInRange = new Set<number>();
  for (const { from, to, parent } of namesWithin(tree.topNode)) {
    if (source.slice(from, to) !== "range" || parent?.name !== "CallExpression") continue;
    parent.cursor().iterate((node) => {
      endsInRange.add(node.to);
    });
  }
  return numbers.filter(({ to }) => !endsInRange.has(to));
}
