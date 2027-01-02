import type { SyntaxNode } from "@lezer/common";

import { type Drawn, frameAt } from "../../../animation/frame";
import { hasReached } from "../../../animation/progress";
import { animationNamed } from "../../../language/animations";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import { withoutMargin } from "../../../language/make";
import type { Signature } from "../../../language/signature";
import type { Clip, FigureObject, Moment } from "../../../objects/object";
import { ObjectKind } from "../../../objects/shape";
import { type Figure, MOST_WORK } from "../../../run";
import type { Program, Span } from "../../../syntax/tree";
import {
  argumentOf,
  numbersToChange,
  statementAt,
  withArgument,
  withoutArgument,
  withWords,
} from "../../program/calls";
import { type Edit, edited } from "../../program/edits";
import { colorsHeld, isLiteral, numbersHeld, textsIn } from "../../program/literals";
import { besideMaker, targetsFor } from "../../program/names";
import { whereMade } from "../../program/repeats";
import { writeValue } from "../../program/write";
import { nameObjects } from "../adding/groups";
import { addAnimation } from "../adding/insert";

export type Setting =
  | "text"
  | "color"
  | "size"
  | "width"
  | "height"
  | "radius"
  | "bend"
  | "solid"
  | "dashed"
  | "bold"
  | "value"
  | "layer";

export type SettingValue = string | number | boolean;

export type Change = { object: FigureObject; name: Setting; value: SettingValue };

type Look = keyof typeof LASTING;

type Given = { call: Span; name: string; signature: Signature };

type Way = { next: Figure | null; isSource?: boolean; isAlone?: boolean };

const LASTING = { color: "recolor", text: "change_to" } as const;
const NUMBER = /^-?\d+(\.\d+)?$/;
const SEARCH_WORK = 1_000_000;

export function settingOf(
  frame: readonly Drawn[],
  { id, shape, parts }: FigureObject,
  name: Setting,
): SettingValue | undefined {
  if (name === "text") return frame[id]?.look.text;
  if (name === "color") return frame[parts[0]?.id ?? id]?.look.color;
  const settings: Partial<Record<string, unknown>> = shape;
  const value = settings[name];
  if (typeof value === "bigint") return Number(value);
  return typeof value === "number" || typeof value === "boolean" ? value : undefined;
}

export function isNumber(value: SettingValue): boolean {
  return NUMBER.test(String(value));
}

export function* waysToChange(
  figure: Figure,
  change: Change,
  moment: Moment,
  among: ReadonlySet<number>,
): Generator<Way> {
  const { program } = figure;
  const { object, name, value } = change;
  if (!isLook(name) || "chart" in object.shape) {
    for (const edit of editsSetting(figure, change, moment)) yield { next: edited(figure, [edit]) };
    return;
  }
  const last = lastChange(object, name, moment);
  const given = givenBy(object, name, last);
  const argument = given && argumentIn(program, given);
  if (argument && !isLiteral(program, argument.value)) {
    const lines = last ? [last.source, ...last.callers] : object.made.lines;
    for (const next of tryEach(figure, editsSource(figure, change, moment, lines))) {
      yield { next, isSource: true };
    }
  }
  const written = writeValue(name === "color" ? "color" : "any", value);
  if (given) yield { next: edited(figure, [replaced(program, given, value, written)]) };
  if (last) {
    yield { next: setAtEnd(figure, object, name, last.step, written) };
    return;
  }
  const call = callSetting(name, written);
  const beside = besideMaker(figure, object, (path) => `${path}${call}`);
  if (beside) yield { next: edited(figure, [beside]), isAlone: true };
  const inside = whereMade(figure, object, among)?.(call);
  if (inside) yield { next: edited(figure, inside), isAlone: true };
}

// Each try reads and runs the whole script, and a new value can turn on a part that did not run.
function* tryEach(figure: Figure, edits: readonly Edit[]): Generator<Figure | null> {
  let left = SEARCH_WORK;
  for (const edit of edits) {
    const budget = { left: MOST_WORK };
    yield edited(figure, [edit], budget);
    left -= figure.program.source.length + MOST_WORK - budget.left;
    if (left < 0) return;
  }
}

function setAtEnd(
  figure: Figure,
  object: FigureObject,
  name: Look,
  step: number,
  written: string,
): Figure | null {
  const named = nameObjects(figure, [object]);
  const targets = named ? targetsFor(named, step)(object).flat() : [];
  const target = targets.find(({ objects }) => objects.length === 1);
  if (!named || !target) return null;
  const settings = () => `${written}, duration=0`;
  return addAnimation(named, LASTING[name], step, [target], settings)?.figure ?? null;
}

function editsSource(
  figure: Figure,
  { object, name, value }: Change,
  moment: Moment,
  lines: readonly Span[],
): Edit[] {
  const { program } = figure;
  const held = String(settingOf(frameAt(figure, moment), object, name));
  const wanted = String(value);
  if (name === "color") {
    return replacing(colorsHeld(program, held, lines), writeValue("color", value));
  }
  const isCode = object.shape.kind === ObjectKind.Code;
  const texts = textsIn(program, (text) => (isCode ? withoutMargin(text) : text) === held);
  const areNumbers = isNumber(held) && isNumber(wanted);
  const numbers = areNumbers ? numbersHeld(program, Number(held), lines) : [];
  return [...replacing(texts, writeValue("any", value)), ...replacing(numbers, wanted)];
}

export function* editsSetting(
  figure: Figure,
  { object, name, value }: Change,
  moment: Moment,
): Generator<Edit> {
  const { program } = figure;
  const { shape, made } = object;
  const type = name === "color" ? "color" : "any";
  const written = writeValue(type, value);
  const last = lastChange(object, name, moment);
  const given = givenBy(object, name, last);
  if (given) yield replaced(program, given, value, written);
  if (last) return;
  if ("value" in shape && name === "value") {
    for (const { from, to, value: held } of numbersToChange(program)) {
      if (Number(held) === Number(shape.value)) yield { from, to, insert: written };
    }
    return;
  }
  const current = settingOf(frameAt(figure, moment), object, name);
  const same = current === undefined ? null : writeValue(type, current);
  for (const line of made.lines) {
    for (const node of leavesOf(statementAt(program, line))) {
      const isSame = program.source.slice(node.from, node.to) === same;
      if (isSame) yield { from: node.from, to: node.to, insert: written };
    }
  }
  if (!isLook(name)) return;
  const line = besideMaker(figure, object, (path) => `${path}${callSetting(name, written)}`);
  if (line) yield line;
}

function lastChange(object: FigureObject, name: Setting, moment: Moment): Clip | undefined {
  if (!isLook(name)) return undefined;
  return (object.parts[0] ?? object).clips.findLast(
    (clip) => clip.change.property === name && hasReached(clip, moment),
  );
}

function givenBy(
  { shape, made }: FigureObject,
  name: Setting,
  last: Clip | undefined,
): Given | null {
  if (last && isLook(name)) {
    return { call: last.source, name, signature: animationNamed(LASTING[name]).takes };
  }
  if (!isMakeable(shape.kind)) return null;
  const signature: Signature = OBJECTS[shape.kind];
  const setting = name === "text" && "name" in signature ? "name" : name;
  return setting in signature ? { call: made.call, name: setting, signature } : null;
}

function argumentIn(program: Program, { call, name, signature }: Given) {
  return argumentOf(program, call, name, Object.keys(signature));
}

function leavesOf(statement: SyntaxNode | null): SyntaxNode[] {
  const leaves: SyntaxNode[] = [];
  statement?.cursor().iterate(({ node }) => {
    if (!node.firstChild) leaves.push(node);
  });
  return leaves;
}

function replaced(program: Program, given: Given, value: SettingValue, written: string): Edit {
  const { call, name, signature } = given;
  const argument = argumentIn(program, given);
  if (!argument && name === "text") return withWords(program, call, written);
  if (!argument) return withArgument(program, call, name, written);
  if (argument.name && value === signature[name]?.default)
    return withoutArgument(program, call, argument);
  return { from: argument.value.from, to: argument.value.to, insert: written };
}

function isLook(name: Setting): name is Look {
  return name in LASTING;
}

function callSetting(name: Look, written: string): string {
  return `.${LASTING[name]}(${written}, duration=0)`;
}

function replacing(spans: readonly Span[], insert: string): Edit[] {
  return spans.map(({ from, to }) => ({ from, to, insert }));
}
