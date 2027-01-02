import { frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { distinct, edited, writePoint } from "../../program/edits";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { describe, isNear, serialize } from "../moving/positions";
import { idsOf } from "../moving/units";
import {
  type Change,
  editsSetting,
  isNumber,
  type Setting,
  settingOf,
  type SettingValue,
  waysToChange,
} from "./ways";

export type Setup = { figure: Figure; others: number };

const LOOKS = ["color", "text"] as const;
const MOVES = new Set(["x", "y", "hop", "slot"]);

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
  let others = 0;
  for (const change of left) {
    const { name, value } = change;
    const object = now.objects[change.object.id];
    if (!object || settingOf(frameAt(now, moment), object, name) === value) continue;
    const alike = left.filter((each) => each.name === name && each.value === value);
    const among = idsOf(alike.map((each) => each.object));
    const next = bestOf(now, { object, name, value }, moment, chosen, among);
    if (!next) return null;
    now = next.figure;
    others = Math.max(others, next.others);
  }
  return { figure: now, others: Math.max(others, changedBetween(figure, now, chosen)) };
}

function changedAtOnce(figure: Figure, changes: readonly Change[], moment: Moment): Figure | null {
  const edits = changes.flatMap(({ object, name, value }) => {
    const [edit] = editsSetting(figure, { object, name, value }, moment);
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
  change: Change,
  moment: Moment,
  chosen: ReadonlySet<number>,
  among: ReadonlySet<number>,
): Setup | null {
  const { name, value } = change;
  let best: Setup | null = null;
  for (const { next, isSource, isAlone } of waysToChange(figure, change, moment, among)) {
    const object = next?.objects[change.object.id];
    if (!object || next.objects.length !== figure.objects.length) continue;
    if (settingOf(frameAt(next, moment), object, name) !== value) continue;
    if (isSource) {
      if (!keepsTheRest(figure, next, moment, change, chosen)) continue;
      const placeOf = isNumber(value) ? ({ look }: FigureObject) => writePoint(look) : placesAsked;
      return { figure: next, others: changedBetween(figure, next, chosen, placeOf) };
    }
    const others = changedBetween(figure, next, chosen);
    const isFromStart = !isAlone || settingOf(frameAt(next, object.made), object, name) === value;
    if (others === 0 && isFromStart) return { figure: next, others };
    if (!best || others < best.others) best = { figure: next, others };
  }
  return best;
}

function keepsTheRest(
  before: Figure,
  after: Figure,
  moment: Moment,
  { name, value }: Change,
  chosen: ReadonlySet<number>,
): boolean {
  const [old, now] = [before, after].map((figure) => frameAt(figure, moment));
  const isInOrder = !isNumber(value);
  return before.objects.every(({ id }) => {
    const isChosen = chosen.has(id);
    const isChanged = isChosen && now?.[id] && settingOf(now, now[id].object, name) === value;
    const kept = LOOKS.filter((look) => !isChanged || look !== name);
    const [was, is] = [old?.[id], now?.[id]].map((drawn) => {
      if (!drawn) return null;
      const { object, look } = drawn;
      const looks = kept.map((property) => [
        object.initial[property],
        look[property],
        object.look[property],
        valuesPlayed(object, property, isInOrder),
      ]);
      return serialize([looks, isChosen && [object.shape, effectsOf(object, isInOrder)]]);
    });
    return was === is;
  });
}

function effectsOf(object: FigureObject, isInOrder: boolean): string[] {
  const effects = object.clips.flatMap(({ step, seconds, duration, change }) => {
    const { property } = change;
    const isMove = MOVES.has(property);
    if (isMove && !isInOrder) return [];
    const setting = isMove || property === "color" || property === "text" ? property : change;
    return serialize([setting, duration, isInOrder && [step, seconds]]);
  });
  return isInOrder ? [...effects, placesAsked(object)] : distinctly(effects);
}

function valuesPlayed(
  { clips }: FigureObject,
  name: (typeof LOOKS)[number],
  isInOrder: boolean,
): string[] {
  const played = clips.flatMap(({ step, seconds, change }) =>
    change.property === name ? serialize([change.to, isInOrder && [step, seconds]]) : [],
  );
  return isInOrder ? played : distinctly(played);
}

function distinctly(values: readonly string[]): string[] {
  return [...new Set(values)].toSorted();
}

function placesAsked({ placements }: FigureObject): string {
  return serialize(
    placements.map(({ step, seconds, adjust, against, asked }) => [
      step,
      seconds,
      adjust,
      against,
      asked,
    ]),
  );
}

function changedBetween(
  before: Figure,
  after: Figure,
  chosen: ReadonlySet<number>,
  placeOf: (object: FigureObject) => string = () => "",
): number {
  return before.objects.filter((object) => {
    const same = after.objects[object.id];
    if (chosen.has(object.id)) return false;
    return !same || describe(object) !== describe(same) || placeOf(object) !== placeOf(same);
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
