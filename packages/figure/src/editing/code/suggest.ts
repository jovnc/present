import type { SyntaxNode } from "@lezer/common";
import { parser } from "@lezer/python";

import { FigureErrorCode } from "../../errors";
import { ANIMATIONS } from "../../language/animations";
import { PLACEMENTS } from "../../language/catalogue";
import { GROUP } from "../../language/functions";
import { animationsOn, objectsIn } from "../../language/members";
import { METHODS } from "../../language/methods";
import { canMove } from "../../language/moving";
import { WEB_PAGE } from "../../language/pages";
import { SET, settingsOf } from "../../language/settings";
import type { ParamType, Signature } from "../../language/signature";
import {
  Callable,
  Constant,
  isColor,
  kindOf,
  Together,
  type Value,
  type ValueKind,
  WHOLE,
} from "../../language/values";
import { can } from "../../objects/abilities";
import { findIcons } from "../../objects/icons";
import { FigureObject } from "../../objects/object";
import { isObjectKind, ObjectKind } from "../../objects/shape";
import { Color, Side } from "../../objects/slide";
import { type Figure, runFigure } from "../../run";
import { childrenOf, split } from "../../syntax/nodes";
import type { Span } from "../../syntax/tree";

type Reading = { text: (span: Span) => string; figure: Figure };

export enum SuggestionGroup {
  Animations = "animations",
  Placements = "placements",
  Contents = "contents",
  Arguments = "arguments",
  Names = "names",
  Objects = "objects",
  Functions = "functions",
  Colors = "colors",
  Sides = "sides",
  Icons = "icons",
}

export type Suggestion = {
  name: string;
  group: SuggestionGroup;
  takes?: Signature;
  holds?: ValueKind;
  writes?: string;
  fits?: boolean;
};

export type Suggestions = { from: number; items: Suggestion[] };

const BRACKETS = new Set(["(", "[", "{"]);
const EDGES = [Side.Top, Side.Bottom, Side.Left, Side.Right];
const SIDES = [Side.Down, Side.Up, Side.Left, Side.Right];
const MOST_GUESSES = 4;
const MOST_ICONS = 40;
const ANIMATION_SIGNATURES: Record<string, Signature> = Object.fromEntries(
  Object.entries(ANIMATIONS).map(([name, { takes }]) => [name, takes]),
);

export function suggestionsAt(
  source: string,
  at: number,
  figure: Figure,
  asked: boolean,
): Suggestions | null {
  const before = source.slice(0, at);
  const node = parser.parse(before).resolveInner(at, -1);
  const reading: Reading = { text: ({ from, to }) => before.slice(from, to), figure };
  const isQuoted = node.name === "String";
  if ((!isQuoted && isWritten(node)) || isNaming(node)) return null;

  const from = isQuoted ? node.from + 1 : before.search(/\w*$/);
  const word = before.slice(from);
  const offer = (items: Suggestion[]) => {
    const isTyped = items.some(({ name, takes }) => name === word && !takes);
    return isTyped && !asked ? null : { from, items };
  };
  if (node.name === "." || node.name === "PropertyName") {
    const owner = node.parent?.firstChild;
    return owner ? offer(membersOf(valueOf(owner, reading))) : null;
  }
  const { type, fitting, unnamed, isByName } = argumentAt(node, reading);
  if (isQuoted) {
    const icons = type === "icon" ? findIcons(word).slice(0, MOST_ICONS) : [];
    return icons.length > 0 ? offer(listed(icons, SuggestionGroup.Icons)) : null;
  }
  if (word === "" && !asked) {
    const offered = isByName ? unnamed : fitting;
    return offered.length > 0 ? offer(offered) : null;
  }
  const items = [...fitting, ...unnamed, ...everything(node, reading)];
  const byName = Map.groupBy(items, ({ name }) => name);
  return offer([...byName.values()].flatMap(([first]) => first ?? []));
}

function isWritten(node: SyntaxNode): boolean {
  if (node.name === "Number" || node.name === "Comment") return true;
  for (let each: SyntaxNode | null = node; each; each = each.parent) {
    if (each.name === "FormatReplacement") return false;
    if (each.name === "String" || each.name === "FormatString") return true;
  }
  return false;
}

function isNaming({ name, parent, prevSibling }: SyntaxNode): boolean {
  if (name !== "VariableName") return false;
  if (parent?.name === "ParamList" || parent?.name === "FunctionDefinition") return true;
  return (
    parent?.name === "ForStatement" && (prevSibling?.name === "for" || prevSibling?.name === ",")
  );
}

function valueOf(node: SyntaxNode, { text, figure }: Reading): Value | undefined {
  const written = text(node);
  let loops = "";
  for (let each = node.parent; each; each = each.parent) {
    const body = each.name === "ForStatement" && each.getChild("Body");
    if (body) loops = ` ${text({ from: each.from, to: body.from })}${loops}`;
  }
  for (let around of new Set([loops, ""])) {
    for (let guesses = 0; guesses < MOST_GUESSES; guesses += 1) {
      const line = `_ = [${written}${around}][0]`;
      const result = runFigure(`${figure.program.source}\n${line}`, figure.measure);
      if (result.ok) return result.figure.names.get("_");
      const { error } = result;
      if (error.code !== FigureErrorCode.NameUnknown || error.name === written) break;
      around = ` for ${error.name} in [0]${around}`;
    }
  }
  return undefined;
}

function membersOf(owner: Value | undefined): Suggestion[] {
  const objects = owner === undefined ? [] : (objectsIn(owner) ?? []);
  const isAny = owner === undefined;
  const animations = isAny || objects.length === 0 ? [] : animationsOn(owner);
  const offered = (all: Record<string, Signature>, group: SuggestionGroup, fits: string[]) =>
    Object.entries(all)
      .filter(([name]) => isAny || fits.includes(name))
      .map(([name, takes]) => ({ name, takes, group }));
  const settings =
    isAny || objects.length > 0 ? settingsOf(objects.map(({ shape }) => shape.kind)) : {};
  const placements = objects.length > 0 && objects.every(canMove) ? Object.keys(PLACEMENTS) : [];
  return [
    ...offered(ANIMATION_SIGNATURES, SuggestionGroup.Animations, animations),
    ...offered(PLACEMENTS, SuggestionGroup.Placements, placements),
    ...(objects.length > 0 ? listed(["hide"], SuggestionGroup.Animations, {}) : []),
    ...(Object.keys(settings).length > 0
      ? listed([SET], SuggestionGroup.Animations, settings)
      : []),
    ...(isAny ? [] : contentsOf(kindOf(owner))),
  ];
}

function contentsOf(kind: ValueKind): Suggestion[] {
  if (kind === ObjectKind.Bar || kind === ObjectKind.Slice) {
    return listed(["value"], SuggestionGroup.Contents);
  }
  if (isObjectKind(kind)) {
    return listed(can(kind, "hasWords") ? ["text"] : [], SuggestionGroup.Contents);
  }
  const group = kind === "webPage" ? SuggestionGroup.Animations : SuggestionGroup.Contents;
  const methods = Object.entries(METHODS[kind] ?? {});
  return methods.map(([name, { takes }]) => ({ name, takes, group }));
}

function listed(names: readonly string[], group: SuggestionGroup, takes?: Signature): Suggestion[] {
  return names.map((name) => ({ name, group, takes }));
}

function everything(node: SyntaxNode, { text, figure }: Reading): Suggestion[] {
  const typed = boundNames(node, text).filter((name) => !figure.names.has(name));
  const together = node.prevSibling?.name === "with" ? "" : "with ";
  const builtins = [...figure.builtins].map(([name, value]) => ({
    name,
    group: groupOf(name, value),
    takes: takesOf(value),
    writes: value instanceof Together ? `${together}${name}:` : undefined,
  }));
  return [...named(figure.names), ...listed(typed, SuggestionGroup.Names), ...builtins];
}

function named(names: Iterable<[string, Value]>): Suggestion[] {
  return Array.from(names, ([name, value]) => ({
    name,
    group: SuggestionGroup.Names,
    holds: kindOf(value),
    takes: takesOf(value),
  }));
}

function takesOf(value: Value): Signature | undefined {
  return value instanceof Callable ? value.takes : undefined;
}

function groupOf(name: string, value: Value): SuggestionGroup {
  if (value instanceof Constant) {
    return isColor(value.name) ? SuggestionGroup.Colors : SuggestionGroup.Sides;
  }
  const isMade = isObjectKind(name) || name === GROUP || name === WEB_PAGE;
  return isMade ? SuggestionGroup.Objects : SuggestionGroup.Functions;
}

function boundNames(node: SyntaxNode, text: Reading["text"]): string[] {
  const names = new Set<string>();
  let top = node;
  while (top.parent) top = top.parent;
  top.cursor().iterate(({ node: each }) => {
    if (each.name !== "VariableName" || each.to === node.to) return;
    const { parent, nextSibling } = each;
    const isAssigned = parent?.name === "AssignStatement" && nextSibling?.name === "AssignOp";
    if (isAssigned || isNaming(each)) names.add(text(each));
  });
  return [...names];
}

const MEMBERS = new Map<string, Signature>(
  Object.entries({ ...ANIMATION_SIGNATURES, ...PLACEMENTS, [SET]: settingsOf([]) }),
);

const NO_ARGUMENT = { type: undefined, fitting: [], unnamed: [], isByName: false };

function argumentAt(
  node: SyntaxNode,
  reading: Reading,
): {
  type: ParamType | undefined;
  fitting: Suggestion[];
  unnamed: Suggestion[];
  isByName: boolean;
} {
  const { text } = reading;
  let list: SyntaxNode | null = BRACKETS.has(node.name) || node.name === "," ? node.parent : node;
  while (list && ["VariableName", "AssignOp", "String"].includes(list.name)) list = list.parent;
  const callee = list?.name === "ArgList" ? list.parent?.firstChild : null;
  if (!list || !callee) return NO_ARGUMENT;

  const value = valueOf(callee, reading) ?? null;
  const member = callee.getChild("PropertyName");
  const signature = takesOf(value) ?? (member && MEMBERS.get(text(member)));
  if (!signature) return NO_ARGUMENT;

  const groups = split(childrenOf(list).slice(1), ({ name }) => name === ",");
  const nameOf = ([first, second]: SyntaxNode[] = []) =>
    first && second?.name === "AssignOp" ? text(first) : undefined;
  const inOrder = Object.keys(signature);
  const isByName = inOrder.every((name) => signature[name]?.by === "name");
  const given = groups.slice(0, -1).map((group, index) => nameOf(group) ?? inOrder[index]);
  const own = nameOf(groups.at(-1));
  const current = own ?? inOrder[groups.length - 1] ?? "";
  const unnamed = own
    ? []
    : inOrder.filter((name) => signature[name]?.by !== "place" && !given.includes(name));
  const type = signature[current]?.type;
  const fitting = valuesFor(current, type, reading.figure.names);
  return {
    type,
    isByName,
    fitting: fitting.map((item) => ({ ...item, fits: true })),
    unnamed: listed(
      unnamed.map((name) => `${name}=`),
      SuggestionGroup.Arguments,
    ),
  };
}

function valuesFor(
  name: string,
  type: ParamType | undefined,
  names: Figure["names"],
): Suggestion[] {
  if (type === "side") return listed(name === "edge" ? EDGES : SIDES, SuggestionGroup.Sides);
  if (type === "target") {
    return listed([Side.Top, Side.Bottom, WHOLE], SuggestionGroup.Sides);
  }
  if (type === "align") return listed([Side.Left, Side.Right], SuggestionGroup.Sides);
  if (type === "color") return listed(Object.values(Color), SuggestionGroup.Colors);
  if (type !== "object" && type !== "place") return [];
  const holding = [...names].filter(([, value]) => (objectsIn(value) ?? []).length > 0);
  const single = Map.groupBy(holding, ([, value]) => value instanceof FigureObject);
  const several = name === "objects" ? single.get(false) : undefined;
  return named([...(single.get(true) ?? []), ...(several ?? [])]);
}
