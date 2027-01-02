import type { SyntaxNode } from "@lezer/common";

import { frameAt } from "../../animation/frame";
import { GROUP } from "../../language/functions";
import { anchorOf } from "../../objects/boxes";
import type { FigureObject, Moment } from "../../objects/object";
import { ObjectKind } from "../../objects/shape";
import type { Figure } from "../../run";
import { isBinding, isSettingName, itemsOf, namesWithin } from "../../syntax/nodes";
import type { Span } from "../../syntax/tree";
import { isMadeIn, isSpan, isWithin } from "./blocks";
import { argumentsOf, LINE_ENDS, statementAt, TIMES } from "./calls";
import { type Edit, insertAt, linesWithout, writePoint } from "./edits";

const BLOCKS = new Set(["ForStatement", "WhileStatement", "WithStatement", "IfStatement"]);
const PLACES = new Set(["next_to", "move_to", "glide_to"]);
const LINES = new Set<string>([ObjectKind.Line, ObjectKind.Arrow]);
const TUPLES = new Set(["TupleExpression", "ParenthesizedExpression"]);
const LISTS = new Set(["ArrayExpression", "ArgList"]);
const SCOPES = new Set([
  "FunctionDefinition",
  "LambdaExpression",
  "ArrayComprehensionExpression",
  "DictionaryComprehensionExpression",
  "ComprehensionExpression",
]);

export type Cutter = {
  isDropped: (node: Span) => boolean;
  usesOf: (name: SyntaxNode) => SyntaxNode[];
  drop: (node: SyntaxNode) => boolean;
  dropComment: (comment: SyntaxNode) => void;
  dropStatement: (statement: SyntaxNode) => boolean;
  dropCall: (call: SyntaxNode) => boolean;
  edits: () => Edit[];
};

export type Filling = { at: Span; paths: readonly string[] };

type Keeping = {
  isKept?: (call: Span) => boolean;
  filling?: Filling | null;
  isEmptying?: boolean;
};

export function createCutter(
  figure: Figure,
  moment: Moment,
  gone: ReadonlySet<FigureObject> = new Set(),
  { isKept = () => false, filling = null, isEmptying = false }: Keeping = {},
): Cutter {
  const { source, tree } = figure.program;
  const statements: SyntaxNode[] = [];
  const items: SyntaxNode[] = [];
  const emptied: SyntaxNode[] = [];
  const rewrites: Edit[] = [];
  const textOf = ({ from, to }: Span) => source.slice(from, to);
  const isDropped = (node: Span) => [...statements, ...items].some((each) => isWithin(node, each));
  const isFilled = (node: Span) => filling !== null && isSpan(filling.at, node);

  const drop = (node: SyntaxNode): boolean => {
    const { parent } = node;
    if (isDropped(node)) return true;
    if (!parent) return false;
    switch (parent.name) {
      case "MemberExpression":
      case "CallExpression":
        return isSpan(parent.firstChild ?? undefined, node) && drop(parent);
      case "ParenthesizedExpression":
      case "ArrayComprehensionExpression":
        return drop(parent);
      case "ArrayExpression":
      case "TupleExpression":
        return dropItem(parent, node);
      case "ArgList":
        return dropArgument(parent, node);
      case "AssignStatement":
        return parent.getChild(",") === null && dropStatement(parent);
      default: {
        const statement = statementAt(figure.program, node);
        return statement !== null && dropStatement(statement);
      }
    }
  };

  const dropItem = (list: SyntaxNode, item: SyntaxNode): boolean => {
    items.push(item);
    return isFilled(list) || itemsOf(list).some((each) => !isDropped(each)) || drop(list);
  };

  const dropArgument = (list: SyntaxNode, node: SyntaxNode): boolean => {
    const call = list.parent;
    const callee = call?.firstChild;
    if (!call || !callee) return false;
    const member = callee.getChild("PropertyName");
    if (textOf(callee) === GROUP) {
      items.push(node);
      return isFilled(list) || itemsOf(list).some((each) => !isDropped(each)) || drop(call);
    }
    if (isFilled(node) || isKept(call)) {
      emptied.push(node);
      return true;
    }
    if (LINES.has(textOf(callee))) return loosen(call, node);
    return member && PLACES.has(textOf(member)) ? settle(call, member) : drop(call);
  };

  const loosen = (call: SyntaxNode, node: SyntaxNode): boolean => {
    const joined = figure.objects.filter(({ made }) => isSpan(made.call, call));
    const [object] = joined;
    const ends = object && frameAt(figure, moment)[object.id]?.line?.ends;
    if (!ends || joined.length > 1) return false;
    const given = argumentsOf(figure.program, call);
    const index = given.findIndex(({ value }) => isSpan(value, node));
    const isStart = (given[index]?.name ?? LINE_ENDS[index]) === LINE_ENDS[0];
    rewrites.push({ from: node.from, to: node.to, insert: writePoint(ends[isStart ? 0 : 1]) });
    return true;
  };

  const settle = (call: SyntaxNode, member: SyntaxNode): boolean => {
    const placed = figure.objects.flatMap(({ id, placements }) =>
      placements.filter((each) => isSpan(each.call, call)).map((placement) => ({ id, placement })),
    );
    const [first] = placed;
    if (!first) return false;
    const frame = frameAt(figure, first.placement);
    const isOne = placed.length === 1;
    const place = isOne ? first.placement : anchorOf(placed.flatMap(({ id }) => frame[id] ?? []));
    const kept = argumentsOf(figure.program, call).filter(({ name }) => name && TIMES.has(name));
    const written = [writePoint(place), ...kept.map(textOf)].join(", ");
    const moving = textOf(member) === "glide_to" ? "glide_to" : "move_to";
    rewrites.push({ from: member.from, to: call.to, insert: `${moving}(${written})` });
    return true;
  };

  const dropStatement = (statement: SyntaxNode): boolean => {
    if (isDropped(statement)) return true;
    const { firstChild: name, lastChild: value } = statement;
    if (isEmptying && name && value && isReadUntilReset(name)) {
      if (!emptied.some((each) => isSpan(each, value))) emptied.push(value);
      return true;
    }
    statements.push(statement);
    const block = statement.parent;
    if (block?.name === "Body" && itemsOf(block).every(isDropped)) {
      const owner = block.parent;
      const isOnly = owner && owner.getChildren("Body").length === 1 && BLOCKS.has(owner.name);
      if (!isOnly || !dropStatement(owner)) return false;
    }
    return namesWithin(statement).filter(binds).every(dropName);
  };

  const usesOf = (name: SyntaxNode): SyntaxNode[] => {
    const owner = ownerOf(name);
    return namesLike(name, tree.topNode).filter(
      (use) => !isDropped(use) && !isSettingName(use) && isSpan(ownerOf(use), owner),
    );
  };

  const dropName = (binding: SyntaxNode): boolean => {
    const { parent } = binding;
    const uses = usesOf(binding);
    if (!uses.some(binds)) return uses.every(drop);
    if (parent?.name !== "AssignStatement") return true;
    const isGone = isEmptyList(parent) || [...gone].some(isMadeIn(parent));
    return !isGone || readsUntilReset(binding, uses).every(drop);
  };

  const isReadUntilReset = (name: SyntaxNode): boolean => {
    if (name.name !== "VariableName" || name.nextSibling?.name !== "AssignOp") return false;
    const uses = usesOf(name);
    return (
      uses.some((use) => binds(use) && use.from !== name.from) &&
      readsUntilReset(name, uses).length > 0
    );
  };

  const namesLike = (name: Span, within: SyntaxNode) =>
    namesWithin(within).filter((node) => textOf(node) === textOf(name));

  const ownerOf = (name: SyntaxNode): SyntaxNode =>
    scopesAround(name).find((scope) => namesLike(name, scope).some(isOwn)) ?? tree.topNode;

  const dropCall = (call: SyntaxNode): boolean => {
    let top = call;
    while (top.parent && isLink(top.parent)) top = top.parent;
    const owner = call.firstChild?.firstChild;
    if (!owner) return false;
    const isWhole = top.parent?.name === "ExpressionStatement";
    const others = callsAlong(top).filter((each) => !isSpan(each, call) && !isPlainGroup(each));
    const isLast = others.every((each) => rewrites.some(({ to }) => to === each.to));
    if (isWhole && isLast) return drop(top);
    rewrites.push({ from: owner.to, to: call.to, insert: "" });
    return true;
  };

  const isPlainGroup = ({ firstChild, node }: SyntaxNode): boolean => {
    if (!firstChild || textOf(firstChild) !== GROUP) return false;
    let isPlain = true;
    node
      .getChild("ArgList")
      ?.cursor()
      .iterate(({ name }) => {
        if (name === "CallExpression") isPlain = false;
      });
    return isPlain;
  };

  const fillingEdits = (): Edit[] => {
    if (!filling) return [];
    const { at, paths } = filling;
    let list = tree.resolveInner(at.from, 1);
    while (list.parent && !isSpan(list, at)) list = list.parent;
    const isList = LISTS.has(list.name);
    const given = isList ? itemsOf(list) : [at];
    const left = given.filter((each) => ![...items, ...emptied].some((one) => isSpan(one, each)));
    const names = left.map(textOf);
    const added = paths.filter((path) => !names.includes(path));
    if (isList) {
      const insert = [...(left.length > 0 ? [""] : []), ...added].join(", ");
      return [insertAt(given.at(-1)?.to ?? at.from + 1, insert)];
    }
    const all = [...names, ...added];
    const insert = all.length > 1 ? `[${all.join(", ")}]` : all.join();
    return [{ from: at.from, to: at.to, insert }];
  };

  const edits = (): Edit[] => [
    ...linesWithout(
      source,
      statements.filter(
        (node) => !statements.some((other) => other !== node && isWithin(node, other)),
      ),
    ),
    ...items
      .filter((node) => ![...statements, ...emptied].some((each) => isWithin(node, each)))
      .flatMap((node) => itemEdit(node, items)),
    ...emptied
      .filter((node) => !isFilled(node) && !isDropped(node))
      .map(({ from, to }) => ({ from, to, insert: "[]" })),
    ...fillingEdits(),
    ...rewrites.filter((edit) => !isDropped(edit)),
  ];

  const dropComment = (comment: SyntaxNode) => {
    statements.push(comment);
  };

  return { isDropped, usesOf, drop, dropComment, dropStatement, dropCall, edits };
}

export function isEmptyList(assignment: SyntaxNode): boolean {
  const list = assignment.getChild("ArrayExpression");
  return list !== null && itemsOf(list).length === 0;
}

function readsUntilReset(binding: SyntaxNode, uses: readonly SyntaxNode[]): SyntaxNode[] {
  const { from, to } = binding;
  const [around = binding] = scopesAround(binding);
  const later = uses.filter((use) => use.from >= to && isSpan(scopesAround(use)[0], around));
  const next = later.find(binds);
  const isSetBefore = uses.some((use) => binds(use) && use.to <= from);
  const end = isSetBefore ? next?.from : endOfBinding(next);
  return later.filter((use) => !binds(use) && use.from < (end ?? Infinity));
}

function endOfBinding(name: SyntaxNode | undefined): number | undefined {
  return name?.parent?.name === "AssignStatement" ? name.parent.to : name?.from;
}

function isLink({ name }: SyntaxNode): boolean {
  return name === "MemberExpression" || name === "CallExpression";
}

function callsAlong(top: SyntaxNode): SyntaxNode[] {
  const calls: SyntaxNode[] = [];
  for (let node: SyntaxNode | null = top; node && isLink(node); node = node.firstChild) {
    if (node.name === "CallExpression") calls.push(node);
  }
  return calls;
}

function scopesAround(name: SyntaxNode): SyntaxNode[] {
  const around: SyntaxNode[] = [];
  let node = name;
  for (; node.parent; node = node.parent) {
    const isDefault = node.name === "ParamList" && !isParameter(name);
    if (SCOPES.has(node.parent.name) && !isDefault) around.push(node.parent);
  }
  return [...around, node];
}

function isOwn(name: SyntaxNode): boolean {
  return isParameter(name) || binds(name);
}

export function binds(name: SyntaxNode): boolean {
  let whole = name;
  while (whole.parent && TUPLES.has(whole.parent.name)) whole = whole.parent;
  return isBinding(whole);
}

function isParameter({ parent, prevSibling }: SyntaxNode): boolean {
  return parent?.name === "ParamList" && prevSibling?.name !== "AssignOp";
}

function itemEdit(node: SyntaxNode, dropped: readonly SyntaxNode[]): Edit[] {
  const list = node.parent;
  if (!list) return [];
  const isGone = (item: SyntaxNode) => dropped.some((each) => isSpan(each, item));
  const all = itemsOf(list);
  const index = all.findIndex((item) => isSpan(item, node));
  const previous = all[index - 1];
  if (previous && isGone(previous)) return [];
  const next = all.slice(index).find((item) => !isGone(item));
  if (next) return [{ from: node.from, to: next.from, insert: "" }];
  return [{ from: previous?.to ?? node.from, to: all.at(-1)?.to ?? node.to, insert: "" }];
}
