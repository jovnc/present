import { fail, FigureErrorCode } from "../errors";
import type { Span } from "../syntax/tree";
import { equals, keyOf, sortedBy } from "./compare";
import { bulkCost, type Run } from "./run";
import { entriesOf, extend, iterate, positionIn } from "./series";
import { ANY, type ArgumentsOf, ITEMS, readArguments, type Signature, SORTING } from "./signature";
import { Callable, Dict, Series, Tuple, type Value, type ValueKind } from "./values";

type Method<Owner> = {
  takes: Signature;
  bind: (owner: Owner, name: string, run: Run) => Callable;
};

function method<Owner, S extends Signature>(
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

const ITEM = { item: ANY } as const satisfies Signature;
const TEXT = { type: "text", required: true, by: "place" } as const;

const TEXT_METHODS: Record<string, Method<string>> = {
  upper: method({}, (text) => text.toUpperCase()),
  lower: method({}, (text) => text.toLowerCase()),
  strip: method({}, (text) => text.trim()),
  startswith: method({ prefix: TEXT }, (text, { prefix }) => text.startsWith(prefix)),
  endswith: method({ suffix: TEXT }, (text, { suffix }) => text.endsWith(suffix)),
  replace: method({ old: TEXT, new: TEXT }, (text, args, at, run) => {
    const replaced = text.replaceAll(args.old, () => args.new);
    run.spend(at, replaced.length);
    return replaced;
  }),
  split: method({ sep: { type: "text" } }, (text, { sep }, at) => {
    if (sep === "")
      fail(at, { code: FigureErrorCode.ArgumentWrong, call: "split", name: "sep", needs: "text" });
    return sep === undefined ? text.split(/\s+/).filter(Boolean) : text.split(sep);
  }),
  join: method(ITEMS, (text, { items }, at, run) => {
    const words = [...iterate(items, run, at)].map((word) =>
      typeof word === "string"
        ? word
        : fail(at, {
            code: FigureErrorCode.ArgumentWrong,
            call: "join",
            name: "items",
            needs: "text",
          }),
    );
    const joined = words.join(text);
    run.spend(at, joined.length);
    return joined;
  }),
};

const LIST_METHODS: Record<string, Method<Value[]>> = {
  append: method(ITEM, (list, { item }) => {
    list.push(item);
    return null;
  }),
  extend: method(ITEMS, (list, { items }, at, run) => {
    extend(list, items, run, at);
    return null;
  }),
  insert: method(
    { index: { type: "whole", required: true, by: "place" }, ...ITEM },
    (list, { index, item }, at, run) => {
      run.spend(at, bulkCost(list.length));
      list.splice(Number(index), 0, item);
      return null;
    },
  ),
  pop: method(
    { index: { type: "whole", default: -1n, by: "place" } },
    (list, { index }, at, run) => {
      run.spend(at, bulkCost(list.length));
      const [taken = null] = list.splice(Number(positionIn(BigInt(list.length), index, at)), 1);
      return taken;
    },
  ),
  remove: method(ITEM, (list, { item }, at, run) => {
    run.spend(at, bulkCost(list.length));
    list.splice(positionOf(list, item, at, run), 1);
    return null;
  }),
  index: method(ITEM, (list, { item }, at, run) => BigInt(positionOf(list, item, at, run))),
  count: method(ITEM, (list, { item }, at, run) =>
    BigInt(list.filter((each) => equals(each, item, run, at)).length),
  ),
  sort: method(SORTING, (list, { key, reverse }, at, run) => {
    list.splice(0, list.length, ...sortedBy([...list], key, reverse, run, at));
    return null;
  }),
  reverse: method({}, (list, _args, at, run) => {
    run.spend(at, bulkCost(list.length));
    list.reverse();
    return null;
  }),
  copy: method({}, (list, _args, at, run) => {
    run.spend(at, list.length);
    return [...list];
  }),
  clear: method({}, (list) => {
    list.length = 0;
    return null;
  }),
};

const DICT_METHODS: Record<string, Method<Dict>> = {
  keys: method({}, (dict, _args, at) => view(dict, at, ({ key }) => key)),
  values: method({}, (dict, _args, at) => view(dict, at, ({ value }) => value)),
  items: method({}, (dict, _args, at) =>
    view(dict, at, ({ key, value }) => new Tuple([key, value])),
  ),
  get: method(
    { key: ANY, default: { type: "any", default: null, by: "place" } },
    (dict, { key, default: otherwise }, at, run) => {
      const entry = dict.entries.get(keyOf(key, run, at));
      return entry ? entry.value : otherwise;
    },
  ),
};

export function methodOf(owner: Value, name: string, run: Run): Callable | null {
  if (typeof owner === "string") return ownMethod(TEXT_METHODS, owner, name, run);
  if (Array.isArray(owner)) return ownMethod(LIST_METHODS, owner, name, run);
  return owner instanceof Dict ? ownMethod(DICT_METHODS, owner, name, run) : null;
}

export const METHODS: Partial<Record<ValueKind, Record<string, { takes: Signature }>>> = {
  text: TEXT_METHODS,
  list: LIST_METHODS,
  dict: DICT_METHODS,
};

function ownMethod<Owner>(
  methods: Record<string, Method<Owner>>,
  owner: Owner,
  name: string,
  run: Run,
): Callable | null {
  return Object.hasOwn(methods, name) ? (methods[name]?.bind(owner, name, run) ?? null) : null;
}

function view(dict: Dict, at: Span, show: (entry: { key: Value; value: Value }) => Value): Series {
  return new Series(
    () => entriesOf(dict, at).map(show),
    () => dict.entries.size,
  );
}

function positionOf(list: Value[], item: Value, at: Span, run: Run): number {
  const position = list.findIndex((each) => equals(each, item, run, at));
  return position < 0 ? fail(at, { code: FigureErrorCode.ItemMissing }) : position;
}
