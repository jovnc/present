import { fail, FigureErrorCode } from "../errors";
import type { Statement } from "../syntax/tree";
import { itemAt, setItem } from "./access";
import { combine } from "./combine";
import { truthy } from "./compare";
import { assign, callable, evaluate } from "./evaluate";
import type { Scope } from "./scope";
import { extend, iterate } from "./series";
import { Callable, Together, type Value } from "./values";

type Outcome = { kind: "break" | "continue" } | { kind: "return"; value: Value } | null;

export function executeAll(statements: Statement[], scope: Scope): Outcome {
  for (const statement of statements) {
    const outcome = execute(statement, scope);
    if (outcome) return outcome;
  }
  return null;
}

function execute(node: Statement, scope: Scope): Outcome {
  const { run } = scope;
  run.spend(node);
  run.statement = { from: node.from, to: node.to };
  run.onStatement(node, scope);

  switch (node.kind) {
    case "assign": {
      const value = evaluate(node.value, scope);
      for (const target of node.targets) assign(target, value, scope);
      return null;
    }
    case "update":
      update(node, scope);
      return null;
    case "expression": {
      const { expression } = node;
      const value = evaluate(expression, scope);
      if (value instanceof Callable && expression.kind !== "call") {
        fail(expression, { code: FigureErrorCode.NotCalled });
      }
      return null;
    }
    case "for": {
      run.statement = node.items;
      for (const item of iterate(evaluate(node.items, scope), run, node.items)) {
        assign(node.target, item, scope);
        const outcome = executeAll(node.body, scope);
        if (outcome?.kind === "break") return null;
        if (outcome?.kind === "return") return outcome;
      }
      return executeAll(node.otherwise, scope);
    }
    case "while":
      for (;;) {
        run.statement = node.test;
        if (!truthy(evaluate(node.test, scope))) return executeAll(node.otherwise, scope);
        const outcome = executeAll(node.body, scope);
        if (outcome?.kind === "break") return null;
        if (outcome?.kind === "return") return outcome;
      }
    case "if":
      run.statement = node.test;
      return executeAll(truthy(evaluate(node.test, scope)) ? node.body : node.otherwise, scope);
    case "with": {
      run.statement = node.context;
      const context = evaluate(node.context, scope);
      if (!(context instanceof Together)) {
        return fail(node.context, { code: FigureErrorCode.OnlyTogether });
      }
      return run.timeline.together(context.lag, () => executeAll(node.body, scope));
    }
    case "def": {
      const { name, params, locals, body } = node;
      const call = (inside: Scope) => {
        const outcome = executeAll(body, inside);
        return outcome?.kind === "return" ? outcome.value : null;
      };
      scope.names.set(name, callable(name, params, scope, call, locals));
      return null;
    }
    case "return":
      return { kind: "return", value: node.value && evaluate(node.value, scope) };
    case "break":
    case "continue":
      return { kind: node.kind };
    case "pass":
      break;
  }
  return null;
}

function update(node: Extract<Statement, { kind: "update" }>, scope: Scope) {
  const { target, operator } = node;
  const { run } = scope;
  const changed = (now: Value) => {
    const by = evaluate(node.value, scope);
    if (Array.isArray(now) && operator === "+") extend(now, by, run, node.value);
    else {
      const next = combine(operator, now, by, run, node);
      if (!Array.isArray(now) || !Array.isArray(next)) return next;
      now.length = 0;
      for (const item of next) now.push(item);
    }
    return now;
  };
  if (target.kind === "index") {
    const owner = evaluate(target.owner, scope);
    const index = evaluate(target.index, scope);
    setItem(owner, index, changed(itemAt(owner, index, target, run)), run, target);
  } else if (target.kind === "name") {
    assign(target, changed(evaluate(target, scope)), scope);
  }
}
