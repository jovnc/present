import type { SyntaxNode } from "@lezer/common";

import { type Drawn, frameAt } from "../../../animation/frame";
import { hasReached } from "../../../animation/progress";
import { animationNamed } from "../../../language/animations";
import { isMakeable, OBJECTS } from "../../../language/catalogue";
import { wholeOf } from "../../../language/moving";
import type { Signature } from "../../../language/signature";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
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
import { distinct, type Edit, edited } from "../../program/edits";
import { besideMaker } from "../../program/names";
import { writeValue } from "../../program/write";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { describe, isNear } from "../moving/positions";
import { idsOf } from "../moving/units";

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

export type Setup = { figure: Figure; others: number };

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

export function changeSetting(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  name: Setting,
  value: SettingValue,
): Setup | null {
  return changeSettings(
    figure,
    picked.map((object) => ({ object, name, value })),
    moment,
  );
}

export function changeSettings(
  figure: Figure,
  changes: readonly Change[],
  moment: Moment,
): Setup | null {
  const touched = changes.map(({ object, name }) => (name === "value" ? wholeOf(object) : object));
  const chosen = idsOf(touched);
  const frame = frameAt(figure, moment);
  const left = changes.filter(
    ({ object, name, value }) => settingOf(frame, object, name) !== value,
  );
  const atOnce = left.length > 1 ? changedAtOnce(figure, left, moment) : null;
  if (atOnce && changedBetween(figure, atOnce, chosen) === 0) return { figure: atOnce, others: 0 };
  let now = figure;
  for (const { object, name, value } of left) {
    const same = now.objects[object.id];
    if (!same || settingOf(frameAt(now, moment), same, name) === value) continue;
    const next = bestOf(now, same, moment, name, value, chosen);
    if (!next) return null;
    now = next;
  }
  return { figure: now, others: changedBetween(figure, now, chosen) };
}

function changedAtOnce(figure: Figure, changes: readonly Change[], moment: Moment): Figure | null {
  const edits = changes.flatMap(({ object, name, value }) => {
    const [edit] = editsSetting(figure, object.id, moment, name, value);
    return edit ? [edit] : [];
  });
  const next = edited(figure, distinct(edits));
  if (next?.objects.length !== figure.objects.length) return null;
  const frame = frameAt(next, moment);
  const isChanged = changes.every(({ object: { id }, name, value }) => {
    const object = next.objects[id];
    return object && settingOf(frame, object, name) === value;
  });
  return isChanged ? next : null;
}

function bestOf(
  figure: Figure,
  { id }: FigureObject,
  moment: Moment,
  name: Setting,
  value: SettingValue,
  chosen: ReadonlySet<number>,
): Figure | null {
  let best: Setup | null = null;
  for (const edit of editsSetting(figure, id, moment, name, value)) {
    const next = edited(figure, [edit]);
    const object = next?.objects[id];
    if (!object || next.objects.length !== figure.objects.length) continue;
    if (settingOf(frameAt(next, moment), object, name) !== value) continue;
    const others = changedBetween(figure, next, chosen);
    if (others === 0) return next;
    if (!best || others < best.others) best = { figure: next, others };
  }
  return best?.figure ?? null;
}

function* editsSetting(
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

function changedBetween(before: Figure, after: Figure, chosen: ReadonlySet<number>): number {
  return before.objects.filter((object) => {
    const same = after.objects[object.id];
    return !chosen.has(object.id) && (!same || describe(object) !== describe(same));
  }).length;
}

export function resizeObject(
  figure: Figure,
  object: FigureObject,
  moment: Moment,
  sizes: ReadonlyMap<Setting, number>,
  held: Point,
): Setup | null {
  const changes = [...sizes].map(([name, value]) => ({ object, name, value }));
  const resized = changeSettings(figure, changes, moment);
  const same = resized?.figure.objects[object.id];
  if (!same || resized.others > 0) return resized;
  const [before, after] = [figure, resized.figure].map((each) =>
    cornerOf(each, object.id, moment, held),
  );
  if (!before || !after) return resized;
  const by = { x: before.x - after.x, y: before.y - after.y };
  if (isNear(by.x, 0) && isNear(by.y, 0)) return resized;
  const plan = planMoves(resized.figure, [same], moment);
  const moved = plan.ok && plan.others === 0 ? dropAt(plan.moves, by) : null;
  return moved ? { figure: moved.figure, others: 0 } : resized;
}

function cornerOf(figure: Figure, id: number, moment: Moment, { x, y }: Point): Point | null {
  const box = frameAt(figure, moment)[id]?.box;
  return box ? { x: box.x + (x * box.width) / 2, y: box.y + (y * box.height) / 2 } : null;
}
