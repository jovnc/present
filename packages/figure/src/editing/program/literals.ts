import type { SyntaxNode } from "@lezer/common";

import { Color, isHex } from "../../objects/slide";
import { readText } from "../../syntax/literals";
import { notSupported } from "../../syntax/nodes";
import type { Program, Span } from "../../syntax/tree";
import { isSpan } from "./blocks";
import { numbersToChange, statementAt } from "./calls";

const TEXTS = new Set(["String", "ContinuedString"]);
const PLAIN = new Set(["Number", "Boolean"]);
const NAMES = new Set<string>(Object.values(Color));
const HOLDERS = new Set([
  "ArrayExpression",
  "TupleExpression",
  "DictionaryExpression",
  "AssignStatement",
]);

export function isLiteral(program: Program, node: SyntaxNode): boolean {
  return TEXTS.has(node.name) || PLAIN.has(node.name) || colorIn(program, node) !== null;
}

export function textsIn(program: Program, isWanted: (text: string) => boolean): Span[] {
  return nodesIn(program).filter((node) => {
    const text = node.parent?.name === "ContinuedString" ? null : textIn(program, node);
    return text !== null && isWanted(text);
  });
}

export function numbersHeld(program: Program, value: number, lines: readonly Span[]): Span[] {
  const held = new Set(nodesIn(program).filter(isHeld(program, lines)).map(placeOf));
  return numbersToChange(program).filter(
    (number) => Number(number.value) === value && held.has(placeOf(number)),
  );
}

export function colorsHeld(program: Program, color: string, lines: readonly Span[]): Span[] {
  return nodesIn(program)
    .filter((node) => colorIn(program, node) === color)
    .filter(isHeld(program, lines));
}

export function flagsHeld(program: Program, written: string, lines: readonly Span[]): Span[] {
  return nodesIn(program)
    .filter(
      ({ name, from, to }) => name === "Boolean" && program.source.slice(from, to) === written,
    )
    .filter(isHeld(program, lines));
}

function placeOf({ from, to }: Span): string {
  return `${from} ${to}`;
}

function isHeld(program: Program, lines: readonly Span[]): (node: SyntaxNode) => boolean {
  const statements = lines.flatMap((line) => statementAt(program, line) ?? []);
  return (node) =>
    HOLDERS.has(node.parent?.name ?? "") ||
    statements.some((statement) => isSpan(statement, statementAt(program, node) ?? undefined));
}

function textIn({ source }: Program, node: SyntaxNode): string | null {
  if (!TEXTS.has(node.name) || node.getChild("FormatString")) return null;
  const reading = { source, numbers: [] };
  const parts = readText(reading, node, (inner) => notSupported(reading, inner));
  return parts.filter((part) => typeof part === "string").join("");
}

function colorIn({ source }: Program, { name, from, to }: SyntaxNode): string | null {
  const written = source.slice(from, to);
  if (name === "VariableName") return NAMES.has(written) ? written : null;
  const inside = written.slice(1, -1);
  return name === "String" && isHex(inside) ? inside : null;
}

function nodesIn({ tree }: Program): SyntaxNode[] {
  const nodes: SyntaxNode[] = [];
  tree.topNode.cursor().iterate(({ node }) => {
    nodes.push(node);
  });
  return nodes;
}
