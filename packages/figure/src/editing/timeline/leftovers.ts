import type { SyntaxNode } from "@lezer/common";

import { METHODS } from "../../language/methods";
import type { Figure } from "../../run";
import { namesWithin } from "../../syntax/nodes";
import type { Program, Span, Statement } from "../../syntax/tree";
import { isWithin, startsStep } from "../program/blocks";
import { statementAt } from "../program/calls";
import { binds, type Cutter, isEmptyList } from "../program/cut";
import { endOfLine } from "../program/edits";

export function dropEmptied({ program }: Figure, cutter: Cutter): boolean {
  const names = namesWithin(program.tree.topNode);
  const textOf = ({ from, to }: Span) => program.source.slice(from, to);
  return names.every((name) => {
    const { parent } = name;
    if (parent?.name !== "AssignStatement" || !binds(name) || !isEmptyList(parent)) return true;
    if (cutter.isDropped(name)) return true;
    const changing = names.filter(
      (use) => textOf(use) === textOf(name) && !binds(use) && isChanged(program, use),
    );
    const isEmptied = changing.some(cutter.isDropped) && changing.every(cutter.isDropped);
    return !isEmptied || cutter.dropStatement(parent);
  });
}

export function dropUnused(
  figure: Figure,
  cutter: Cutter,
  ran: readonly Statement[],
  effects: readonly Span[],
): boolean {
  const { program } = figure;
  const names = namesWithin(program.tree.topNode);
  const textOf = ({ from, to }: Span) => program.source.slice(from, to);
  const isUsedByDropped = (name: SyntaxNode) =>
    names.some((use) => textOf(use) === textOf(name) && cutter.isDropped(use));
  const left = effects.filter((span) => !cutter.isDropped(span));
  const unused = program.statements
    .filter((statement) => ran.includes(statement) && !startsStep(figure, statement))
    .toReversed();
  return unused.every((statement) => {
    const node = statementAt(program, statement);
    if (!node || cutter.isDropped(node)) return true;
    const changed = namesChangedIn(program, node).filter((name) => !cutter.isDropped(name));
    const isUnused =
      changed.length > 0 &&
      !left.some((span) => isWithin(span, node)) &&
      namesWithin(node).some(isUsedByDropped) &&
      !changed.some((name) => isReadAfter(cutter, name, node));
    return !isUnused || cutter.dropStatement(node);
  });
}

function namesChangedIn(program: Program, statement: SyntaxNode): SyntaxNode[] {
  const own = statement.name === "FunctionDefinition" ? statement.getChild("VariableName") : null;
  if (own) return [own];
  return namesWithin(statement).filter((name) => binds(name) || isChanged(program, name));
}

function isChanged({ source }: Program, name: SyntaxNode): boolean {
  let top = name;
  while (top.parent?.name === "MemberExpression" && top.parent.firstChild?.from === name.from) {
    top = top.parent;
  }
  const { parent } = top;
  if (parent?.name === "AssignStatement") return binds(top);
  if (parent?.name === "UpdateStatement") return top.prevSibling === null;
  const method = top.getChild("PropertyName");
  return (
    parent?.name === "CallExpression" &&
    method !== null &&
    source.slice(method.from, method.to) in (METHODS.list ?? {})
  );
}

function isReadAfter(cutter: Cutter, name: SyntaxNode, statement: Span): boolean {
  const uses = cutter.usesOf(name).filter((use) => !isWithin(use, statement));
  const [next, ...others] = uses.filter((use) => use.from >= statement.to);
  if (uses.some((use) => use.from < statement.from && isInFunction(use))) return true;
  if (!next) return false;
  const { parent } = next;
  const isReadInIt =
    parent?.name === "AssignStatement" && others.some((use) => isWithin(use, parent));
  return !binds(next) || isReadInIt;
}

function isInFunction(name: SyntaxNode): boolean {
  for (let node = name.parent; node; node = node.parent) {
    if (node.name === "FunctionDefinition" || node.name === "LambdaExpression") return true;
  }
  return false;
}

export function dropHeadings({ program }: Figure, cutter: Cutter) {
  const { source, tree } = program;
  tree.cursor().iterate(({ name, node }) => {
    if (name !== "Comment" || cutter.isDropped(node)) return;
    const start = source.lastIndexOf("\n", node.from - 1) + 1;
    if (source.slice(start, node.from).trim() !== "") return;
    if (isAboveDropped(program, cutter, node)) cutter.dropComment(node);
  });
}

function isAboveDropped({ source, tree }: Program, cutter: Cutter, comment: SyntaxNode): boolean {
  let isAbove = false;
  for (let at = endOfLine(source, comment.to) + 1; at < source.length;) {
    const end = endOfLine(source, at);
    const line = source.slice(at, end);
    if (line.trim() === "") break;
    const first = at + line.search(/\S/);
    if (source[first] === "#") {
      at = end + 1;
      continue;
    }
    const statement = statementIn(tree.resolveInner(first, 1));
    if (!statement || !cutter.isDropped(statement)) return false;
    isAbove = true;
    const length = source.slice(statement.from, statement.to).trimEnd().length;
    at = endOfLine(source, statement.from + length) + 1;
  }
  return isAbove;
}

function statementIn(node: SyntaxNode): SyntaxNode | null {
  let each: SyntaxNode | null = node;
  while (each && each.parent?.name !== "Body" && each.parent?.name !== "Script") each = each.parent;
  return each;
}
