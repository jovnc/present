import type { SyntaxNode } from "@lezer/common";

import type { Scope } from "../../language/scope";
import { Constant, Tuple, type Value } from "../../language/values";
import type { FigureObject } from "../../objects/object";
import { type Figure, runProgram } from "../../run";
import { childrenOf, isBinding, itemsOf, namesWithin } from "../../syntax/nodes";
import type { Program, Span, Statement } from "../../syntax/tree";
import { isSpan, isWithin, spotOf } from "./blocks";
import { statementAt } from "./calls";
import { above, below, type Edit, indented, insertAt } from "./edits";
import { freeName, pathTo, writeKey } from "./names";

type Written = ReadonlyMap<string, string | null>;

export type Round = {
  step: number;
  order: number;
  values: Written;
  paths: Written;
  lists: ReadonlyMap<string, { isEmpty: boolean }>;
};

export type Test = { holds: string; fails: string };

type Held = { statement: Statement; name: string; naming: Edit[]; after: string[] };

const REPEATING = new Set(["ForStatement", "WhileStatement", "FunctionDefinition"]);
const MOST_NAMES = 6;

export function collecting(figure: Figure, object: FigureObject): Edit[] {
  const held = holding(figure, object);
  const top = held && topOf(figure.program, held.statement);
  if (!top) return [];
  const { statement, name, naming, after } = held;
  const { source } = figure.program;
  const stem = /^\w+$/.test(name) ? name : object.shape.kind.toLowerCase();
  const list = freeName(/[sx]$/.test(stem) ? `${stem}es` : `${stem}s`, namesTaken(figure));
  return [
    above(source, top, `${list} = []`),
    ...naming,
    below(source, statement, [`${list}.append(${name})`, ...after].join("\n")),
  ];
}

export function whereMade(
  figure: Figure,
  object: FigureObject,
  among: ReadonlySet<number>,
  last: Span | undefined = object.made.lines.at(-1),
): ((call: string) => Edit[]) | null {
  const held = holding(figure, object);
  if (!held) return null;
  const { statement, name, naming, after } = held;
  const rounds = roundsOf(figure, statement);
  const made = figure.objects.filter((each) => isSpan(each.made.lines.at(-1), statement));
  const each = made.length / rounds.length;
  const index = made.indexOf(object);
  const own = rounds[Math.floor(index / each)];
  if (!own || !Number.isInteger(each)) return null;
  const place = index % each;
  const isAmong = (_: Round, round: number) => among.has(made[round * each + place]?.id ?? -1);
  const test = rounds.every(isAmong) ? null : testFor(rounds, isAmong, own);
  const item = made[0]?.parts.length ? place - 1 : place;
  const path = each === 1 || item < 0 ? name : `${name}[${item}]`;
  const { block } = spotOf(figure.program, statement) ?? { block: [] };
  const end = block.find((other) => last && isWithin(last, other)) ?? statement;
  return (call) => {
    const line = test ? when(test, `${path}${call}`) : `${path}${call}`;
    return [...naming, below(figure.program.source, end, [line, ...after].join("\n"))];
  };
}

export function testForStep(figure: Figure, step: number): Test | null {
  const start = figure.stepStarts[step - 1]?.at(-1);
  return start ? testFor(roundsOf(figure, start), (round) => round.step === step - 1) : null;
}

export function testFor(
  rounds: readonly Round[],
  isWanted: (round: Round, index: number) => boolean,
  own = rounds.find(isWanted),
): Test | null {
  const wanted = rounds.filter(isWanted);
  const others = rounds.filter((round) => !wanted.includes(round));
  if (!own) return null;
  for (const [name, { isEmpty }] of others.length > 0 ? own.lists : []) {
    const isLike = (round: Round) => round.lists.get(name)?.isEmpty === isEmpty;
    const isUnlike = (round: Round) => round.lists.get(name)?.isEmpty === !isEmpty;
    if (!wanted.every(isLike) || !others.every(isUnlike)) continue;
    return isEmpty ? { holds: `not ${name}`, fails: name } : { holds: name, fails: `not ${name}` };
  }
  for (const held of ["values", "paths"] as const) {
    const textOf = (round: Round, name: string) => round[held].get(name) ?? null;
    const names = [...own[held].keys()].filter((name) => textOf(own, name) !== null);
    for (const name of names) {
      const texts = new Set(wanted.map((round) => textOf(round, name)));
      if (texts.has(null) || others.some((round) => texts.has(textOf(round, name)))) continue;
      const written = [...texts].join(", ");
      return texts.size === 1
        ? { holds: `${name} == ${written}`, fails: `${name} != ${written}` }
        : { holds: `${name} in [${written}]`, fails: `${name} not in [${written}]` };
    }
    const chosen = choicesOf(names).find((some) =>
      others.every((round) => some.some((name) => textOf(round, name) !== textOf(own, name))),
    );
    if (!chosen) continue;
    const holds = chosen.map((name) => `${name} == ${textOf(own, name)}`).join(" and ");
    return { holds, fails: `not (${holds})` };
  }
  return null;
}

export function when({ holds }: Test, lines: string): string {
  return `if ${holds}:\n${indented(lines, "    ")}`;
}

export function roundsOf({ program, measure }: Figure, statement: Span): Round[] {
  if (!topOf(program, statement)) return [];
  const around = namesAround(program, statement);
  const visits: (Pick<Round, "step" | "order" | "lists"> & { held: [string, Value][] })[] = [];
  const { names } = runProgram(program, measure, {
    onStatement: (each, scope) => {
      if (!isSpan(each, statement)) return;
      const { step, order } = scope.run.timeline.now();
      const held = around.flatMap((name) => heldBy(scope, name));
      const lists = held.flatMap(([name, value]) =>
        Array.isArray(value) ? [[name, { isEmpty: value.length === 0 }] as const] : [],
      );
      visits.push({ step, order, held, lists: new Map(lists) });
    },
  });
  return visits.map(({ step, order, held, lists }) => {
    const written = (write: (value: Value, name: string) => string | null) =>
      new Map(held.map(([name, value]) => [name, write(value, name)]));
    return {
      step,
      order,
      lists,
      values: written((value) => (isPlain(value) ? writeKey(value) : null)),
      paths: written((value, name) => {
        if (isPlain(value)) return writeKey(value);
        const others = [...names].filter(([each]) => each !== name);
        return pathTo(value, others) ?? (isWritable(value) ? writeKey(value) : null);
      }),
    };
  });
}

function heldBy(scope: Scope, name: string): [string, Value][] {
  const value = scope.names.get(name);
  if (value !== undefined) return [[name, value]];
  return scope.outer ? heldBy(scope.outer, name) : [];
}

function holding(figure: Figure, { made, shape }: FigureObject): Held | null {
  const { program } = figure;
  const line = made.lines.at(-1);
  const spot = line ? spotOf(program, line) : null;
  const statement = spot?.block[spot.index];
  if (!statement) return null;
  const textOf = ({ from, to }: Span) => program.source.slice(from, to);
  if (statement.kind === "assign") {
    const [target, ...others] = statement.targets;
    if (!target || target.kind === "unpack" || others.length > 0) return null;
    return { statement, name: textOf(target), naming: [], after: [] };
  }
  const fresh = freeName(shape.kind.toLowerCase(), namesTaken(figure));
  if (statement.kind === "return" && statement.value) {
    const naming = [{ from: statement.from, to: statement.value.from, insert: `${fresh} = ` }];
    return { statement, name: fresh, naming, after: [`return ${fresh}`] };
  }
  if (statement.kind !== "expression") return null;
  const { expression } = statement;
  const callee = expression.kind === "call" ? expression.callee : null;
  if (callee?.kind === "member" && callee.name === "append") {
    return { statement, name: `${textOf(callee.owner)}[-1]`, naming: [], after: [] };
  }
  const naming = [insertAt(statement.from, `${fresh} = `)];
  return { statement, name: fresh, naming, after: [] };
}

export function isInLoop(program: Program, statement: Span): boolean {
  const [around] = blocksAround(program, statement);
  return around !== undefined && around.name !== "FunctionDefinition";
}

function topOf({ statements }: Program, statement: Span): Statement | null {
  const top = statements.find((each) => isWithin(statement, each));
  return top && !isSpan(top, statement) ? top : null;
}

function namesAround(program: Program, statement: Span): string[] {
  const isBefore = ({ name, to }: SyntaxNode) => name === "AssignStatement" && to <= statement.from;
  const names = blocksAround(program, statement)
    .flatMap(childrenOf)
    .flatMap((part) =>
      part.name === "Body"
        ? itemsOf(part).filter(isBefore).flatMap(namesWithin).filter(isBinding)
        : namesWithin(part),
    )
    .map(({ from, to }) => program.source.slice(from, to));
  return [...new Set(names)].slice(0, MOST_NAMES);
}

function blocksAround(program: Program, statement: Span): SyntaxNode[] {
  const around: SyntaxNode[] = [];
  for (let node = statementAt(program, statement)?.parent; node; node = node.parent) {
    if (REPEATING.has(node.name)) around.push(node);
  }
  return around;
}

function namesTaken({ program: { source, tree }, builtins }: Figure): Set<string> {
  const used = namesWithin(tree.topNode).map(({ from, to }) => source.slice(from, to));
  return new Set([...used, ...builtins.keys()]);
}

function choicesOf(names: readonly string[]): string[][] {
  return names
    .reduce<string[][]>((some, name) => [...some, ...some.map((each) => [...each, name])], [[]])
    .toSorted((one, other) => one.length - other.length);
}

function isWritable(value: Value): boolean {
  if (value instanceof Tuple) return value.items.every(isWritable);
  return isPlain(value) || value instanceof Constant;
}

function isPlain(value: Value): boolean {
  return ["string", "bigint", "number", "boolean"].includes(typeof value);
}
