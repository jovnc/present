import type { Span } from "../syntax/tree";
import type { Run } from "./run";
import { type ArgumentsOf, readArguments, type Signature } from "./signature";
import { Callable, type Value } from "./values";

export type Method<Owner> = {
  takes: Signature;
  bind: (owner: Owner, name: string, run: Run) => Callable;
};

export function method<Owner, S extends Signature>(
  signature: S,
  body: (owner: Owner, args: ArgumentsOf<S>, at: Span, run: Run) => Value,
): Method<Owner> {
  return {
    takes: signature,
    bind: (owner, name, run) =>
      new Callable(signature, (args) => {
        if (typeof owner === "string") run.spend(args.at, owner.length);
        return body(owner, readArguments(name, signature, args), args.at, run);
      }),
  };
}

export function ownMethod<Owner>(
  methods: Record<string, Method<Owner>>,
  owner: Owner,
  name: string,
  run: Run,
): Callable | null {
  return Object.hasOwn(methods, name) ? (methods[name]?.bind(owner, name, run) ?? null) : null;
}
