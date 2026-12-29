import type { SyntaxNode } from "@lezer/common";

import { fail, FigureErrorCode } from "../errors";
import type { NumberLiteral } from "./tree";

export type Reading = { source: string; numbers: NumberLiteral[] };

const PUNCTUATION = new Set(["(", ")", "[", "]", "{", "}", ",", ":", ";"]);

export function childrenOf(node: SyntaxNode): SyntaxNode[] {
  const children: SyntaxNode[] = [];
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.name !== "Comment") children.push(child);
  }
  return children;
}

export function itemsOf(node: SyntaxNode): SyntaxNode[] {
  return withoutPunctuation(childrenOf(node));
}

export function withoutPunctuation(nodes: SyntaxNode[]): SyntaxNode[] {
  return nodes.filter((node) => !PUNCTUATION.has(node.name));
}

export function textOf({ source }: Reading, node: SyntaxNode): string {
  return source.slice(node.from, node.to);
}

export function split(nodes: SyntaxNode[], isBoundary: (node: SyntaxNode) => boolean) {
  const groups: SyntaxNode[][] = [[]];
  for (const node of nodes) {
    if (isBoundary(node)) groups.push([]);
    else groups.at(-1)?.push(node);
  }
  return groups;
}

export function only(node: SyntaxNode | undefined, place: SyntaxNode): SyntaxNode {
  return node ?? fail(place, { code: FigureErrorCode.NotValidHere });
}

export function namesWithin(top: SyntaxNode): SyntaxNode[] {
  const names: SyntaxNode[] = [];
  top.cursor().iterate(({ name, node }) => {
    if (name === "VariableName") names.push(node);
  });
  return names;
}

export function isBinding(node: SyntaxNode): boolean {
  const { parent } = node;
  const binder = parent?.name === "AssignStatement" ? "AssignOp" : "in";
  if (parent?.name === "ArgList") return false;
  for (let next = node.nextSibling; next; next = next.nextSibling) {
    if (next.name === binder) return true;
  }
  return false;
}

export function isSettingName({ parent, nextSibling }: SyntaxNode): boolean {
  return parent?.name === "ArgList" && nextSibling?.name === "AssignOp";
}

const CONSTRUCTS: Record<string, string> = {
  SetExpression: "set",
  SetComprehensionExpression: "set",
  NamedExpression: ":=",
  Ellipsis: "...",
};

export function notSupported(reading: Reading, node: SyntaxNode, construct?: string): never {
  const word = /^(\w+|\W)/.exec(textOf(reading, node))?.[0] ?? node.name;
  return fail(node, {
    code: FigureErrorCode.NotSupported,
    construct: construct ?? CONSTRUCTS[node.name] ?? word,
  });
}
