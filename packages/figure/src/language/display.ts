import { fail, FigureErrorCode } from "../errors";
import type { Span } from "../syntax/tree";
import { decimalText } from "./numbers";
import { bulkCost, type Run } from "./run";
import { Constant, Dict, kindOf, Range, Tuple, type Value } from "./values";

const ESCAPES: Record<string, string> = { "\\": "\\\\", "\n": "\\n", "\r": "\\r", "\t": "\\t" };

type Spending = Pick<Run, "spend">;

export function textFor(value: Value, run: Spending, at: Span): string {
  return typeof value === "string" ? value : quotedFor(value, run, at);
}

export function quotedFor(value: Value, run: Spending, at: Span): string {
  run.spend(at, typeof value === "string" ? bulkCost(value.length) : 1);
  const each = (item: Value) => quotedFor(item, run, at);
  if (value === null) return "None";
  if (typeof value === "boolean") return value ? "True" : "False";
  if (typeof value === "bigint") return String(value);
  if (typeof value === "number") return decimalText(value);
  if (typeof value === "string") return quote(value);
  if (Array.isArray(value)) return `[${value.map(each).join(", ")}]`;
  if (value instanceof Tuple) {
    return `(${value.items.map(each).join(", ")}${value.items.length === 1 ? "," : ""})`;
  }
  if (value instanceof Dict) {
    const entries = [...value.entries.values()].map(
      (entry) => `${each(entry.key)}: ${each(entry.value)}`,
    );
    return `{${entries.join(", ")}}`;
  }
  if (value instanceof Range) {
    const { start, stop, step } = value;
    return `range(${start}, ${stop}${step === 1n ? "" : `, ${step}`})`;
  }
  if (value instanceof Constant) return value.name;
  return fail(at, { code: FigureErrorCode.NoTextForm, kind: kindOf(value) });
}

function quote(text: string): string {
  const mark = text.includes("'") && !text.includes('"') ? '"' : "'";
  const inside = text.replaceAll(/[\\'\p{Cc}]/gu, (character) => {
    if (character === "'") return mark === "'" ? "\\'" : character;
    const code = character.charCodeAt(0).toString(16).padStart(2, "0");
    return ESCAPES[character] ?? `\\x${code}`;
  });
  return `${mark}${inside}${mark}`;
}
