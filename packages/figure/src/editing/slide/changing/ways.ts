import type { SyntaxNode } from "@lezer/common";

import { type Drawn, frameAt } from "../../../animation/frame";
import { hasReached } from "../../../animation/progress";
import { animationNamed } from "../../../language/animations";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import { withoutMargin } from "../../../language/make";
import { SET, settingsOf } from "../../../language/settings";
import type { Signature } from "../../../language/signature";
import type { Clip, FigureObject, Moment } from "../../../objects/object";
import { ObjectKind, type TextStyle } from "../../../objects/shape";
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
import { distinct, type Edit, edited } from "../../program/edits";
import { colorsHeld, flagsHeld, isLiteral, numbersHeld, textsIn } from "../../program/literals";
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
  | keyof TextStyle
  | "value"
  | "layer";

export type SettingValue = string | number | boolean;

export type Change = { object: FigureObject; name: Setting; value: SettingValue };

type Look = keyof typeof LASTING;

type Given = { call: Span; lines: readonly Span[]; name: string; signature: Signature };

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
  return isSettingValue(value) ? value : undefined;
}

function isSettingValue(value: unknown): value is SettingValue {
  return ["string", "number", "boolean"].includes(typeof value);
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
  if (name === "value" || "chart" in object.shape) {
    for (const edit of editsSetting(figure, change, moment)) yield { next: edited(figure, [edit]) };
    return;
  }
  const last = lastChange(object, name, moment);
  const given = givenBy(object, name, last);
  const written = writeValue(name === "color" ? "color" : "any", value);
  const own = (isLook(name) ? [] : object.settings.toReversed()).map(({ call, lines }) =>
    replaced(program, { call, lines, name, signature: {} }, value, written),
  );
  for (const next of tryEach(figure, distinct(own))) yield { next };
  const argument = given && argumentIn(program, given);
  if (argument && !isLiteral(program, argument.value)) {
    for (const next of tryEach(figure, editsSource(figure, change, moment, given.lines))) {
      yield { next, isSource: true };
    }
  }
  const set = setLast(object, name);
  if (given && !set) yield { next: edited(figure, [replaced(program, given, value, written)]) };
  if (last && isLook(name)) {
    yield { next: setAtEnd(figure, object, name, last.step, written) };
    return;
  }
  if (!isLook(name) && !(name in settingsOf([object.shape.kind]))) return;
  const call = callSetting(name, written);
  const beside = besideMaker(figure, object, (path) => `${path}${call}`, set?.lines);
  if (beside) yield { next: edited(figure, [beside]), isAlone: true };
  const inside = whereMade(figure, object, among, set?.lines.at(-1))?.(call);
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
  const now = settingOf(frameAt(figure, moment), object, name);
  const [held, wanted] = [String(now), String(value)];
  if (typeof now === "boolean") {
    return replacing(flagsHeld(program, writeValue("any", now), lines), writeValue("any", value));
  }
  if (typeof now === "number") {
    return replacing(numbersHeld(program, now, lines), writeValue("any", value));
  }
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

function givenBy(object: FigureObject, name: Setting, last: Clip | undefined): Given | null {
  const { shape, made } = object;
  if (last && isLook(name)) {
    const { source, callers } = last;
    const { takes } = animationNamed(LASTING[name]);
    return { call: source, lines: [source, ...callers], name, signature: takes };
  }
  const set = setLast(object, name);
  if (set) return { ...set, name, signature: {} };
  if (!isMakeable(shape.kind)) return null;
  const signature: Signature = OBJECTS[shape.kind];
  const setting = name === "text" && "name" in signature ? "name" : name;
  return setting in signature ? { ...made, name: setting, signature } : null;
}

function setLast({ settings }: FigureObject, name: Setting) {
  return settings.findLast(({ names }) => names.includes(name));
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

function callSetting(name: Setting, written: string): string {
  if (!isLook(name)) return `.${SET}(${name}=${written})`;
  return `.${LASTING[name]}(${written}, duration=0)`;
}

function replacing(spans: readonly Span[], insert: string): Edit[] {
  return spans.map(({ from, to }) => ({ from, to, insert }));
}
