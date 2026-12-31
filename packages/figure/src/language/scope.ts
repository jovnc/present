import { fail, FigureErrorCode } from "../errors";
import type { Span } from "../syntax/tree";
import type { Run } from "./run";
import type { Value } from "./values";

export type Scope = {
  readonly names: Map<string, Value>;
  readonly outer: Scope | null;
  readonly run: Run;
  readonly locals?: ReadonlySet<string>;
};

export function scopeInside(outer: Scope, locals?: ReadonlySet<string>): Scope {
  return { names: new Map(), outer, run: outer.run, locals };
}

export function lookUp(name: string, scope: Scope, at: Span): Value {
  for (let each: Scope | null = scope; each; each = each.outer) {
    const value = each.names.get(name);
    if (value !== undefined) return value;
    if (each.locals?.has(name)) fail(at, { code: FigureErrorCode.NameBeforeValue, name });
  }
  return fail(at, { code: FigureErrorCode.NameUnknown, name });
}
