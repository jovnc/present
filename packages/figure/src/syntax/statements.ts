import type { SyntaxNode } from "@lezer/common";

import { fail, FigureErrorCode } from "../errors";
import { readExpression, readList, readParams, readTarget } from "./expressions";
import {
  childrenOf,
  itemsOf,
  notSupported,
  only,
  type Reading,
  split,
  textOf,
  withoutPunctuation,
} from "./nodes";
import { ARITHMETIC, type Statement, type Target } from "./tree";

type Place = { locals: Set<string> | null; inLoop: boolean };

export function readStatements(reading: Reading, nodes: SyntaxNode[]): Statement[] {
  return readBlock(reading, nodes, { locals: null, inLoop: false }, "");
}

function readBlock(
  reading: Reading,
  nodes: SyntaxNode[],
  place: Place,
  indentation: string | null = null,
): Statement[] {
  let expected = indentation;
  for (const node of nodes) {
    const lineStart = reading.source.lastIndexOf("\n", node.from - 1) + 1;
    const before = reading.source.slice(lineStart, node.from);
    if (before.trim() !== "") continue;
    expected ??= before;
    if (before !== expected) fail(node, { code: FigureErrorCode.Indentation });
  }
  return nodes
    .flatMap((node) => (node.name === "StatementGroup" ? itemsOf(node) : node))
    .map((node) => readStatement(reading, node, place));
}

function readStatement(reading: Reading, node: SyntaxNode, place: Place): Statement {
  const span = { from: node.from, to: node.from + textOf(reading, node).trimEnd().length };
  const parts = childrenOf(node);
  const [word, first] = parts;
  if (word?.name === "async") return notSupported(reading, node);

  const [body, otherwiseBody] = parts.filter(isBody);
  const block = (part: SyntaxNode | undefined, inside: Place) =>
    part ? readBlock(reading, withoutPunctuation(childrenOf(part)), inside) : [];
  const looped = { ...place, inLoop: true };
  const bind = (nodes: SyntaxNode[]) => {
    const target = readTarget(reading, nodes, node);
    for (const name of namesIn(target)) place.locals?.add(name);
    return target;
  };

  switch (node.name) {
    case "AssignStatement": {
      const typeless = parts.filter(({ name }) => name !== "TypeDef");
      const targets = split(typeless, ({ name }) => name === "AssignOp");
      const value = targets.pop() ?? [];
      if (targets.length === 0) return { kind: "pass", ...span };
      return {
        kind: "assign",
        targets: targets.map(bind),
        value: readList(reading, value, node),
        ...span,
      };
    }
    case "UpdateStatement": {
      const sign = only(
        parts.find(({ name }) => name === "UpdateOp"),
        node,
      );
      const operator = ARITHMETIC.find((each) => `${each}=` === textOf(reading, sign));
      if (!operator) return notSupported(reading, sign, textOf(reading, sign));
      const [changed = [], value = []] = split(parts, (part) => part === sign);
      const target = bind(changed);
      if (target.kind === "unpack") return fail(target, { code: FigureErrorCode.NotValidHere });
      return { kind: "update", target, operator, value: readList(reading, value, node), ...span };
    }
    case "ExpressionStatement":
      return { kind: "expression", expression: readList(reading, parts, node), ...span };
    case "ForStatement": {
      const between = parts.slice(1, parts.findIndex(isBody));
      const [target = [], items = []] = split(between, ({ name }) => name === "in");
      return {
        kind: "for",
        target: bind(target),
        items: readList(reading, items, node),
        body: block(body, looped),
        otherwise: block(otherwiseBody, place),
        ...span,
      };
    }
    case "WhileStatement":
      return {
        kind: "while",
        test: readExpression(reading, only(first, node)),
        body: block(body, looped),
        otherwise: block(otherwiseBody, place),
        ...span,
      };
    case "IfStatement": {
      const readBranch = ([start, test, inside, next, ...rest]: SyntaxNode[]): Statement => ({
        kind: "if",
        test: readExpression(reading, only(inside && test, node)),
        body: block(inside, place),
        otherwise: next?.name === "elif" ? [readBranch([next, ...rest])] : block(rest[0], place),
        from: only(start, node).from,
        to: span.to,
      });
      return readBranch(parts);
    }
    case "WithStatement": {
      const extra = parts[2];
      if (extra && !isBody(extra)) return notSupported(reading, extra);
      const context = readExpression(reading, only(first, node));
      return { kind: "with", context, body: block(body, place), ...span };
    }
    case "FunctionDefinition": {
      const name = textOf(reading, only(first, node));
      place.locals?.add(name);
      const params = readParams(reading, only(parts[2], node));
      const locals = new Set<string>();
      const statements = block(body, { locals, inLoop: false });
      return { kind: "def", name, params, body: statements, locals, ...span };
    }
    case "ReturnStatement": {
      if (!place.locals) return fail(node, { code: FigureErrorCode.NotValidHere });
      const value = first ? readList(reading, parts.slice(1), node) : null;
      return { kind: "return", value, ...span };
    }
    case "BreakStatement":
    case "ContinueStatement":
      if (!place.inLoop) return fail(node, { code: FigureErrorCode.NotValidHere });
      return { kind: node.name === "BreakStatement" ? "break" : "continue", ...span };
    case "PassStatement":
      return { kind: "pass", ...span };
    default:
      return notSupported(reading, node);
  }
}

function isBody({ name }: SyntaxNode): boolean {
  return name === "Body";
}

function namesIn(target: Target): string[] {
  if (target.kind === "name") return [target.name];
  return target.kind === "unpack" ? target.targets.flatMap(namesIn) : [];
}
