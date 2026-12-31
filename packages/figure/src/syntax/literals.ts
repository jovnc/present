import type { SyntaxNode } from "@lezer/common";

import { fail, FigureErrorCode } from "../errors";
import { childrenOf, itemsOf, notSupported, only, type Reading, textOf } from "./nodes";
import type { Expression, NumberLiteral, TextPart } from "./tree";

const WHOLE = /^(0[xob][\da-f_]+|[\d_]+)$/i;
const LEADING_ZERO = /^0[\d_]*[1-9]/;
const LOOSE_UNDERSCORE = /__|_(?![\da-f])|\._/i;

export function readNumber(reading: Reading, node: SyntaxNode): NumberLiteral {
  const text = textOf(reading, node);
  if (/j$/i.test(text)) return notSupported(reading, node);
  const whole = WHOLE.test(text);
  if ((whole && LEADING_ZERO.test(text)) || LOOSE_UNDERSCORE.test(text)) {
    return fail(node, { code: FigureErrorCode.NotValidHere });
  }
  const digits = text.replaceAll("_", "");
  const value = whole ? BigInt(digits) : Number(digits);
  if (value === Infinity) return fail(node, { code: FigureErrorCode.NumberTooLarge });
  const literal: NumberLiteral = { kind: "number", value, from: node.from, to: node.to };
  reading.numbers.push(literal);
  return literal;
}

const OPENING = /^([a-z]*)("""|'''|"|')/i;

const ESCAPES: Record<string, string> = {
  "\\\n": "",
  "\\\\": "\\",
  "\\'": "'",
  '\\"': '"',
  "\\a": "\x07",
  "\\b": "\b",
  "\\f": "\f",
  "\\n": "\n",
  "\\r": "\r",
  "\\t": "\t",
  "\\v": "\v",
};

const HEX_ESCAPE = /^\\(x[\da-f]{2}|u[\da-f]{4}|U00(0[\da-f]|10)[\da-f]{4})$/i;

export function readText(
  reading: Reading,
  node: SyntaxNode,
  expression: (node: SyntaxNode) => Expression,
): TextPart[] {
  if (node.name === "ContinuedString") {
    return childrenOf(node).flatMap((part) => readText(reading, part, expression));
  }
  const [opening = "", prefix = "", quote = ""] = OPENING.exec(textOf(reading, node)) ?? [];
  if (/b/i.test(prefix)) return notSupported(reading, node);
  const pieces = childrenOf(node);
  const end = node.to - quote.length;
  const start = node.from + opening.length;
  if (end < Math.max(start, pieces.at(-1)?.to ?? 0) || reading.source.slice(end, node.to) !== quote)
    return fail(node, { code: FigureErrorCode.MissingQuote });

  const formatted = node.name === "FormatString";
  const plain = (from: number, to: number) => {
    const text = reading.source.slice(from, to);
    if (!formatted) return text;
    if (/[{}]/.test(text.replaceAll("{{", "").replaceAll("}}", ""))) {
      fail(node, { code: FigureErrorCode.NotValidHere });
    }
    return text.replaceAll("{{", "{").replaceAll("}}", "}");
  };
  const parts: TextPart[] = [];
  let at = start;
  for (const piece of pieces) {
    parts.push(plain(at, piece.from));
    parts.push(
      piece.name === "Escape"
        ? unescape(reading, piece)
        : readReplacement(reading, piece, expression),
    );
    at = piece.to;
  }
  return [...parts, plain(at, end)];
}

function unescape(reading: Reading, node: SyntaxNode): string {
  const text = textOf(reading, node);
  if (/^\\[xuU]/.test(text)) {
    return HEX_ESCAPE.test(text)
      ? String.fromCodePoint(Number.parseInt(text.slice(2), 16))
      : fail(node, { code: FigureErrorCode.NotValidHere });
  }
  if (/^\\[N0-7]/.test(text)) return notSupported(reading, node, text);
  return ESCAPES[text] ?? text;
}

function readReplacement(
  reading: Reading,
  node: SyntaxNode,
  expression: (node: SyntaxNode) => Expression,
): TextPart {
  const [value, ...details] = itemsOf(node);
  let form: string | null = null;
  let decimals: number | null = null;
  for (const detail of details) {
    const text = textOf(reading, detail);
    const [, digits] = /^:\.(\d{1,2})f$/.exec(text) ?? [];
    if (digits) decimals = Number(digits);
    else if (text === "!r" || text === "!s") form = text;
    else return fail(detail, { code: FigureErrorCode.NotSupported, construct: text });
  }
  if (form && decimals !== null) return fail(node, { code: FigureErrorCode.NotValidHere });
  return { value: expression(only(value, node)), quoted: form === "!r", decimals };
}
