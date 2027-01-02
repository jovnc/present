import type { SyntaxNode } from "@lezer/common";

import { type Drawn, frameAt } from "../../../animation/frame";
import { hasReached } from "../../../animation/progress";
import { animationNamed } from "../../../language/animations";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import type { Signature } from "../../../language/signature";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Figure } from "../../../run";
import type { Program, Span } from "../../../syntax/tree";
import {
  argumentOf,
  numbersToChange,
  statementAt,
  withArgument,
  withoutArgument,
  withWords,
} from "../../program/calls";
import type { Edit } from "../../program/edits";
import { besideMaker } from "../../program/names";
import { writeValue } from "../../program/write";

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

const LASTING = { color: "recolor", text: "change_to" } as const;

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

export function* editsSetting(
  figure: Figure,
  id: number,
  moment: Moment,
  name: Setting,
  value: SettingValue,
): Generator<Edit> {
  const { program, objects } = figure;
  const object = objects[id];
  if (!object) return;
  const { shape, parts, made } = object;
  const type = name === "color" ? "color" : "any";
  const written = writeValue(type, value);
  const lasting = name === "color" || name === "text" ? LASTING[name] : null;
  const last = (parts[0] ?? object).clips.findLast(
    (clip) => clip.change.property === name && hasReached(clip, moment),
  );
  if (last && lasting) {
    yield replaced(program, last.source, name, animationNamed(lasting).takes, value, written);
    return;
  }
  if (isMakeable(shape.kind)) {
    const signature: Signature = OBJECTS[shape.kind];
    const setting = name === "text" && "name" in signature ? "name" : name;
    if (setting in signature) {
      yield replaced(program, made.call, setting, signature, value, written);
    }
  }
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
  if (!lasting) return;
  const line = besideMaker(figure, object, (path) => `${path}.${lasting}(${written}, duration=0)`);
  if (line) yield line;
}

function leavesOf(statement: SyntaxNode | null): SyntaxNode[] {
  const leaves: SyntaxNode[] = [];
  statement?.cursor().iterate(({ node }) => {
    if (!node.firstChild) leaves.push(node);
  });
  return leaves;
}

function replaced(
  program: Program,
  call: Span,
  name: string,
  signature: Signature,
  value: SettingValue,
  written: string,
): Edit {
  const given = argumentOf(program, call, name, Object.keys(signature));
  if (!given && name === "text") return withWords(program, call, written);
  if (!given) return withArgument(program, call, name, written);
  if (given.name && value === signature[name]?.default)
    return withoutArgument(program, call, given);
  return { from: given.value.from, to: given.value.to, insert: written };
}
