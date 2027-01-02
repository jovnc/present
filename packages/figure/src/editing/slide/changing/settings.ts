import { type Drawn, frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import { FigureObject, type Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { distinct, edited } from "../../program/edits";
import { movesPagesAlike } from "../../program/pages";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { describe, isNear, PLACES } from "../moving/positions";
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

const PLACE = ["x", "y", "hop"];
const MOVES = new Set([...PLACE, "slot"]);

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
  const held = settingOf(frameAt(figure, moment), change.object, name);
  const isNumeric = held !== undefined && isNumber(held) && isNumber(value);
  let best: Setup | null = null;
  for (const { next, isSource, isAlone } of waysToChange(figure, change, moment, among)) {
    const object = next?.objects[change.object.id];
    if (!object || next.objects.length !== figure.objects.length) continue;
    if (settingOf(frameAt(next, moment), object, name) !== value) continue;
    if (isSource) {
      if (!keepsTheRest(figure, next, moment, change, chosen, isNumeric)) continue;
      return { figure: next, others: isNumeric ? changedBetween(figure, next, chosen, true) : 0 };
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
  isNumeric: boolean,
): boolean {
  const now = frameAt(after, moment);
  const isSame = frameAt(before, moment).every((old, id) => {
    const drawn = now[id];
    if (!drawn) return false;
    const isChosen = chosen.has(id);
    const changed = isChosen && settingOf(now, drawn.object, name) === value ? name : null;
    const [was, is] = [old, drawn].map((each) =>
      write(isNumeric ? looksBesides(each, changed, isChosen) : allBesides(each.object, changed)),
    );
    return was === is;
  });
  if (!isSame || !movesPagesAlike(before.pageMoves, after.pageMoves)) return false;
  return isNumeric || besidesThings(before) === besidesThings(after);
}

function besidesThings({ stepLengths, waits, groups }: Figure): string {
  return write([stepLengths, waits, groups.map(({ objects, isKept }) => [isKept, objects])]);
}

function allBesides(object: FigureObject, changed: Setting | null): unknown {
  const { shape, made, initial, look, clips, placements } = object;
  const free = new Set<string | null>([...PLACE, changed]);
  const looks = [initial, look].map((each) =>
    Object.entries(each).filter(([name]) => !free.has(name)),
  );
  const played = clips.map(({ step, seconds, duration, change }) => {
    const { property } = change;
    return [step, seconds, duration, free.has(property) ? property : change];
  });
  const placed = placements.map(({ step, seconds, adjust, against, asked, x, y }) => {
    const isSwap = asked.length === 0;
    return [step, seconds, adjust, against, isSwap ? [x, y] : asked];
  });
  return [shape, made.step, made.seconds, looks, played, placed, sidesPassed(object)];
}

// Words can move things, which changes how far a swap swings out but not to which side.
function sidesPassed({ clips }: FigureObject): number[] {
  return clips.flatMap(({ change }) =>
    change.property === "hop" ? [Math.sign(change.by.x), Math.sign(change.by.y)] : [],
  );
}

// A new number may sort or count differently, so what moves and when may differ too.
function looksBesides({ object, look }: Drawn, changed: Setting | null, isChosen: boolean) {
  const { shape, initial, clips } = object;
  const looks = (["color", "text"] as const)
    .filter((name) => name !== changed)
    .map((name) => [initial[name], look[name], object.look[name]]);
  const played = clips.flatMap(({ duration, change }) => {
    const { property } = change;
    if (property === "color" || property === "text") {
      return write([property, property !== changed && change.to, isChosen && duration]);
    }
    return isChosen && !MOVES.has(property) ? write([change, duration]) : [];
  });
  return [looks, [...new Set(played)].toSorted(), isChosen && shape];
}

function write(settings: unknown): string {
  return JSON.stringify(settings, (_, value: unknown) => {
    if (value instanceof FigureObject) return value.id;
    if (typeof value === "number") return Number(value.toFixed(PLACES));
    return typeof value === "bigint" ? String(value) : value;
  });
}

function changedBetween(
  before: Figure,
  after: Figure,
  chosen: ReadonlySet<number>,
  isMoving = false,
): number {
  const read = isMoving ? drawnFrom : describe;
  const changed = before.objects.filter((object) => {
    const same = after.objects[object.id];
    return !chosen.has(object.id) && (!same || read(object) !== read(same));
  });
  const isRetimed = isMoving && besidesThings(before) !== besidesThings(after);
  return changed.length + Number(isRetimed);
}

function drawnFrom({ shape, made, initial, look, clips }: FigureObject): string {
  const played = clips.map(({ step, seconds, duration, change }) => [
    step,
    seconds,
    duration,
    change,
  ]);
  return write([shape, made.step, made.seconds, initial, look, played]);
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
