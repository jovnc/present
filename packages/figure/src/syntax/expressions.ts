import type { SyntaxNode } from "@lezer/common";

import { fail, FigureErrorCode } from "../errors";
import { readNumber, readText } from "./literals";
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
import { readOperators } from "./operators";
import type { Clause, Entry, Expression, Param, Target } from "./tree";

export function readExpression(reading: Reading, node: SyntaxNode): Expression {
  const span = { from: node.from, to: node.to };
  const read = (child: SyntaxNode) => readExpression(reading, child);

  switch (node.name) {
    case "BinaryExpression":
    case "UnaryExpression":
      return readOperators(reading, node, read);
    case "ConditionalExpression": {
      const [chosen, , test, , otherwise] = childrenOf(node);
      return {
        kind: "choice",
        chosen: read(only(chosen, node)),
        test: read(only(test, node)),
        otherwise: read(only(otherwise, node)),
        ...span,
      };
    }
    case "Number":
      return readNumber(reading, node);
    case "String":
    case "FormatString":
    case "ContinuedString":
      return { kind: "text", parts: readText(reading, node, read), ...span };
    case "Boolean":
      return { kind: "constant", value: textOf(reading, node) === "True", ...span };
    case "None":
      return { kind: "constant", value: null, ...span };
    case "VariableName":
      return { kind: "name", name: textOf(reading, node), ...span };
    case "ParenthesizedExpression":
      return read(only(itemsOf(node)[0], node));
    case "ArrayExpression":
      return { kind: "list", items: itemsOf(node).map(read), ...span };
    case "TupleExpression":
      return { kind: "tuple", items: itemsOf(node).map(read), ...span };
    case "DictionaryExpression":
      return { kind: "dict", entries: readEntries(reading, itemsOf(node), node), ...span };
    case "ArrayComprehensionExpression":
      return readComprehension(reading, node, false);
    case "ComprehensionExpression":
      return readComprehension(reading, node, true);
    case "DictionaryComprehensionExpression": {
      const [entry, clauses] = readClauses(reading, node);
      const [first] = readEntries(reading, withoutPunctuation(entry), node);
      if (!first) return fail(node, { code: FigureErrorCode.NotValidHere });
      return { kind: "dictComprehension", entry: first, clauses, ...span };
    }
    case "MemberExpression":
      return readMember(reading, node);
    case "CallExpression":
      return readCall(reading, node);
    case "LambdaExpression": {
      const parts = childrenOf(node);
      const params = readParams(reading, only(parts[1], node));
      return { kind: "lambda", params, body: read(only(parts.at(-1), node)), ...span };
    }
    default:
      return notSupported(reading, node);
  }
}

export function readList(reading: Reading, nodes: SyntaxNode[], place: SyntaxNode): Expression {
  const items = withoutPunctuation(nodes);
  const [first] = items;
  if (nodes.length === 1 && first) return readExpression(reading, first);
  const last = nodes.at(-1) ?? place;
  return {
    kind: "tuple",
    items: items.map((item) => readExpression(reading, item)),
    from: only(first, place).from,
    to: last.to,
  };
}

export function readTarget(reading: Reading, nodes: SyntaxNode[], place: SyntaxNode): Target {
  return asTarget(readList(reading, nodes, place));
}

function asTarget(expression: Expression): Target {
  if (expression.kind === "name" || expression.kind === "index") return expression;
  if (expression.kind === "list" || expression.kind === "tuple") {
    const { items, from, to } = expression;
    return { kind: "unpack", targets: items.map(asTarget), from, to };
  }
  if (expression.kind === "member") {
    fail(expression, { code: FigureErrorCode.MemberSet, name: expression.name });
  }
  if (expression.kind === "slice") {
    fail(expression, { code: FigureErrorCode.NotSupported, construct: "[:] =" });
  }
  return fail(expression, { code: FigureErrorCode.NotValidHere });
}

export function readParams(reading: Reading, node: SyntaxNode): Param[] {
  if (node.name !== "ParamList") return [];
  const params: Param[] = [];
  for (const group of split(
    childrenOf(node).filter((child) => !/^[()]$/.test(child.name)),
    isComma,
  )) {
    const [name, ...rest] = group.filter((child) => child.name !== "TypeDef");
    if (!name) continue;
    if (name.name !== "VariableName") return notSupported(reading, name);
    const param = {
      name: textOf(reading, name),
      fallback: rest[1] ? readExpression(reading, rest[1]) : null,
    };
    const misplaced = !param.fallback && params.at(-1)?.fallback;
    if (misplaced || params.some((other) => other.name === param.name)) {
      return fail(name, { code: FigureErrorCode.NotValidHere });
    }
    params.push(param);
  }
  return params;
}

const isComma = (node: SyntaxNode) => node.name === ",";

function readEntries(reading: Reading, items: SyntaxNode[], node: SyntaxNode): Entry[] {
  const entries: Entry[] = [];
  for (let index = 0; index < items.length; index += 2) {
    const key = only(items[index], node);
    if (key.name === "**") return notSupported(reading, key);
    const value = only(items[index + 1], node);
    entries.push({ key: readExpression(reading, key), value: readExpression(reading, value) });
  }
  return entries;
}

function readComprehension(reading: Reading, node: SyntaxNode, lazy: boolean): Expression {
  const [items, clauses] = readClauses(reading, node);
  if (items.length > 1) return fail(node, { code: FigureErrorCode.NotValidHere });
  const item = readExpression(reading, only(items[0], node));
  return { kind: "comprehension", lazy, item, clauses, from: node.from, to: node.to };
}

function readClauses(reading: Reading, node: SyntaxNode): [SyntaxNode[], Clause[]] {
  const nodes = childrenOf(node).slice(1, -1);
  const starts = nodes.flatMap(({ name }, index) => (name === "for" || name === "if" ? index : []));
  const readOne = ([first, extra]: SyntaxNode[]) =>
    extra
      ? fail(extra, { code: FigureErrorCode.NotValidHere })
      : readExpression(reading, only(first, node));
  const clauses = starts.map((start, index): Clause => {
    const [word, ...rest] = nodes.slice(start, starts[index + 1]);
    if (word?.name === "if") return { kind: "if", test: readOne(rest) };
    const [target = [], items = []] = split(rest, ({ name }) => name === "in");
    return { kind: "for", target: readTarget(reading, target, node), items: readOne(items) };
  });
  return [nodes.slice(0, starts[0]), clauses];
}

function readMember(reading: Reading, node: SyntaxNode): Expression {
  const span = { from: node.from, to: node.to };
  const [first, access, property] = childrenOf(node);
  const owner = readExpression(reading, only(first, node));
  if (access?.name !== "Subscript") {
    const { from, to } = only(property, node);
    const name = reading.source.slice(from, to);
    return { kind: "member", owner, name, nameAt: { from, to }, ...span };
  }
  const inside = childrenOf(access).slice(1, -1);
  const [index] = inside;
  if (index?.name !== "Slice") {
    return { kind: "index", owner, index: readList(reading, inside, access), ...span };
  }
  if (inside.length > 1) return notSupported(reading, access, "[:, ]");
  const bounds = split(childrenOf(index), ({ name }) => name === ":").map(([bound]) =>
    bound ? readExpression(reading, bound) : null,
  );
  return { kind: "slice", owner, bounds, ...span };
}

function readCall(reading: Reading, node: SyntaxNode): Expression {
  const [first, list] = childrenOf(node);
  const callee = readExpression(reading, only(first, node));
  const inside = childrenOf(only(list, node)).slice(1, -1);
  const positional: Expression[] = [];
  const named: { name: string; value: Expression }[] = [];

  if (inside.some(({ name }) => name === "for")) {
    positional.push(readComprehension(reading, only(list, node), true));
  } else {
    for (const [argument, equals, value] of split(inside, isComma)) {
      if (!argument) continue;
      if (argument.name.startsWith("*")) return notSupported(reading, argument);
      const name = textOf(reading, argument);
      const misplaced = equals ? named.some((other) => other.name === name) : named.length > 0;
      if (misplaced) return fail(argument, { code: FigureErrorCode.NotValidHere });
      if (equals) named.push({ name, value: readExpression(reading, only(value, node)) });
      else positional.push(readExpression(reading, argument));
    }
  }

  return { kind: "call", callee, positional, named, from: node.from, to: node.to };
}
