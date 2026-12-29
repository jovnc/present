import { fail, FigureErrorCode } from "../errors";
import type { Clause, Expression, Param, Span, Target, TextPart } from "../syntax/tree";
import { itemAt, memberOf, setItem, sliceOf } from "./access";
import { combine } from "./combine";
import { HOLDS, truthy } from "./compare";
import { quotedFor, textFor } from "./display";
import { toPlaces } from "./numbers";
import { lookUp, type Scope, scopeInside } from "./scope";
import { iterate } from "./series";
import { type Param as ParamRule, readArguments } from "./signature";
import {
  type Arguments,
  Callable,
  Dict,
  kindOf,
  Series,
  Together,
  toNumeric,
  Tuple,
  type Value,
} from "./values";

const DEEPEST_CALL = 150;

export function evaluate(node: Expression, scope: Scope): Value {
  const { run } = scope;
  run.spend(node);
  const read = (part: Expression) => evaluate(part, scope);

  switch (node.kind) {
    case "number":
      return run.overrides.get(node.from) ?? node.value;
    case "constant":
      return node.value;
    case "text": {
      const text = node.parts.map((part) => partText(part, scope, node)).join("");
      if (node.parts.length > 1) run.spend(node, text.length);
      return text;
    }
    case "name":
      return lookUp(node.name, scope, node);
    case "list":
      return node.items.map(read);
    case "tuple":
      return new Tuple(node.items.map(read));
    case "dict": {
      const dict = new Dict();
      for (const { key, value } of node.entries) setItem(dict, read(key), read(value), run, key);
      return dict;
    }
    case "comprehension": {
      const items = eachMatch(node.clauses, scope).map((inside) => evaluate(node.item, inside));
      return node.lazy ? new Series(() => items) : [...items];
    }
    case "dictComprehension": {
      const dict = new Dict();
      for (const inside of eachMatch(node.clauses, scope)) {
        const key = evaluate(node.entry.key, inside);
        setItem(dict, key, evaluate(node.entry.value, inside), run, node);
      }
      return dict;
    }
    case "not":
      return !truthy(read(node.operand));
    case "negative":
    case "positive": {
      const value = read(node.operand);
      const number = toNumeric(value);
      if (number === null) {
        const kind = kindOf(value);
        return fail(node, { code: FigureErrorCode.CannotCombine, left: "number", right: kind });
      }
      return node.kind === "negative" ? -number : number;
    }
    case "arithmetic":
      return combine(node.operator, read(node.left), read(node.right), run, node);
    case "comparison": {
      let left = read(node.first);
      for (const { operator, operand } of node.rest) {
        const right = read(operand);
        if (!HOLDS[operator](left, right, run, node)) return false;
        left = right;
      }
      return true;
    }
    case "and":
    case "or": {
      const left = read(node.left);
      return truthy(left) === (node.kind === "and") ? read(node.right) : left;
    }
    case "choice":
      return truthy(read(node.test)) ? read(node.chosen) : read(node.otherwise);
    case "member":
      return memberOf(read(node.owner), node.name, node.nameAt, run);
    case "index":
      return itemAt(read(node.owner), read(node.index), node, run);
    case "slice":
      return sliceOf(
        read(node.owner),
        node.bounds.map((bound) => bound && read(bound)),
        node,
        run,
      );
    case "call": {
      const callee = read(node.callee);
      const positional = node.positional.map(read);
      const named = new Map(node.named.map(({ name, value }) => [name, read(value)]));
      const at = { from: node.from, to: node.to };
      return call(callee, { positional, named, at }, node.callee);
    }
    case "lambda":
      break;
  }
  return callable("lambda", node.params, scope, (inside) => evaluate(node.body, inside));
}

function partText(part: TextPart, scope: Scope, at: Span): string {
  if (typeof part === "string") return part;
  const { run } = scope;
  const value = evaluate(part.value, scope);
  if (part.quoted) return quotedFor(value, run, part.value);
  if (part.decimals === null) return textFor(value, run, part.value);
  const number = toNumeric(value);
  if (number === null) {
    return fail(at, { code: FigureErrorCode.NotANumber, text: textFor(value, run, part.value) });
  }
  return toPlaces(Number(number), part.decimals, at);
}

function call(callee: Value, args: Arguments, at: Span): Value {
  if (callee instanceof Callable) return callee.call(args);
  if (!(callee instanceof Together)) return fail(at, { code: FigureErrorCode.NotCallable });
  const signature = { lag: { type: "nonNegative", default: 0 } } as const;
  return new Together(readArguments("together", signature, args).lag);
}

function eachMatch(clauses: Clause[], outer: Scope): Generator<Scope> {
  const scope = scopeInside(outer);
  const itemsOf = ({ items }: Extract<Clause, { kind: "for" }>) =>
    iterate(evaluate(items, scope), scope.run, items);
  const [first] = clauses;
  const start = first?.kind === "for" ? itemsOf(first) : null;

  const match = function* (position: number): Generator<Scope> {
    const clause = clauses[position];
    if (!clause) yield scope;
    else if (clause.kind === "if") {
      if (truthy(evaluate(clause.test, scope))) yield* match(position + 1);
    } else {
      for (const item of (position === 0 && start) || itemsOf(clause)) {
        assign(clause.target, item, scope);
        yield* match(position + 1);
      }
    }
  };
  return match(0);
}

export function callable(
  name: string,
  params: Param[],
  outer: Scope,
  body: (scope: Scope) => Value,
  locals?: ReadonlySet<string>,
): Callable {
  const { run } = outer;
  const signature: Record<string, Extract<ParamRule, { type: "any" }>> = Object.fromEntries(
    params.map(({ name: param, fallback }) => [
      param,
      fallback
        ? { type: "any", default: evaluate(fallback, outer) }
        : { type: "any", required: true },
    ]),
  );
  return new Callable(signature, (args) => {
    const given = readArguments(name, signature, args);
    const scope = scopeInside(outer, locals);
    for (const { name: param } of params) scope.names.set(param, given[param] ?? null);
    if (run.calls.length >= DEEPEST_CALL) fail(args.at, { code: FigureErrorCode.CallsTooDeep });
    const caller = run.statement;
    run.calls.push({ ...caller, call: args.at });
    const result = body(scope);
    run.calls.pop();
    run.statement = caller;
    return result;
  });
}

export function assign(target: Target, value: Value, scope: Scope) {
  const { run } = scope;
  switch (target.kind) {
    case "name":
      scope.names.set(target.name, value);
      return;
    case "index":
      setItem(evaluate(target.owner, scope), evaluate(target.index, scope), value, run, target);
      return;
    case "unpack": {
      const values = [...iterate(value, run, target)];
      if (values.length !== target.targets.length) {
        fail(target, {
          code: FigureErrorCode.UnpackMismatch,
          names: target.targets.length,
          values: values.length,
        });
      }
      for (const [index, each] of target.targets.entries()) {
        assign(each, values[index] ?? null, scope);
      }
    }
  }
}
