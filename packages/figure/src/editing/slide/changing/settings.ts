import { frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { distinct, edited } from "../../program/edits";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { describe, isNear } from "../moving/positions";
import { idsOf } from "../moving/units";
import { type Change, editsSetting, type Setting, settingOf, type SettingValue } from "./ways";

export type Setup = { figure: Figure; others: number };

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
