import { type Drawn, frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import { SET } from "../../../language/settings";
import { anchorOf } from "../../../objects/boxes";
import { FigureObject, type Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { distinct, edited, writePoint } from "../../program/edits";
import { targetsFor } from "../../program/names";
import { movesPagesAlike } from "../../program/pages";
import { whereMade } from "../../program/repeats";
import { writeValue } from "../../program/write";
import { nameObjects } from "../adding/groups";
import { additionsIn, stepsPlaying } from "../adding/insert";
import { dropAt, tidy } from "../moving/drops";
import { planAtOnce, planMoves } from "../moving/plan-move";
import { describe, isNear } from "../moving/positions";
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

const STILL: Point = { x: 0, y: 0 };
const PLACE = ["x", "y", "hop"];
const PART_SIZES = ["pitch", "tall", "offset", "width", "height", "size"];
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
  const isNumeric = name === "text" && held !== undefined && isNumber(held) && isNumber(value);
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
      write(
        isNumeric
          ? looksBesides(each, changed, isChosen)
          : allBesides(each.object, changed, isChosen),
      ),
    );
    return was === is;
  });
  if (!isSame || !movesPagesAlike(before.pageMoves, after.pageMoves)) return false;
  return isNumeric || besidesThings(before) === besidesThings(after);
}

function besidesThings({ stepLengths, waits, groups }: Figure): string {
  return write([stepLengths, waits, groups.map(({ objects, isKept }) => [isKept, objects])]);
}

function allBesides(object: FigureObject, changed: Setting | null, isChosen: boolean): unknown {
  const { shape, made, initial, look, clips, placements } = object;
  const isPart = isChosen && changed === null && "chart" in shape;
  const free = new Set<string | null>([...PLACE, changed, ...(isPart ? PART_SIZES : [])]);
  const looks = [shape, initial, look].map((each) =>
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
  return [made.step, made.seconds, looks, played, placed, sidesPassed(object)];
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
    return typeof value === "bigint" ? String(value) : value;
  });
}

function changedBetween(
  before: Figure,
  after: Figure,
  chosen: ReadonlySet<number>,
  isMoving = false,
): number {
  const changed = before.objects.filter((object) => {
    const same = after.objects[object.id];
    if (chosen.has(object.id)) return false;
    if (!same || describe(object) !== describe(same)) return true;
    return isMoving && placesOf(object) !== placesOf(same);
  });
  const isRetimed = isMoving && besidesThings(before) !== besidesThings(after);
  return changed.length + Number(isRetimed);
}

function placesOf(object: FigureObject): string {
  const { initial, placements, look } = object;
  return write([[initial, ...placements, look].map(writePoint), sidesPassed(object)]);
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
  const corner = cornerOf(figure, object.id, moment, held);
  const offBy = (each: Figure) => {
    const now = cornerOf(each, object.id, moment, held);
    return corner && now ? { x: corner.x - now.x, y: corner.y - now.y } : STILL;
  };
  const by = offBy(resized.figure);
  if (isStill(by)) return resized;
  const atOnce = planAtOnce(resized.figure, [same], moment);
  const shifted =
    atOnce || same.settings.length === 0
      ? null
      : (shiftedWhereSet(resized.figure, same, by) ?? setWhereMade(figure, object, changes, by));
  if (shifted && isStill(offBy(shifted))) return { figure: shifted, others: 0 };
  const plan = atOnce ? null : planMoves(resized.figure, [same], moment);
  const moves = atOnce ?? (plan?.ok && plan.others === 0 ? plan.moves : []);
  const moved = dropAt(moves, by);
  if (moved) return { figure: moved.figure, others: 0 };
  for (const placed of placedInStep(resized.figure, same, moment.step, by)) {
    const others = changedBetween(resized.figure, placed, idsOf([object]), true);
    if (isStill(offBy(placed)) && others === 0) return { figure: placed, others };
  }
  return resized;
}

function* placedInStep(
  figure: Figure,
  object: FigureObject,
  step: number,
  by: Point,
): Generator<Figure> {
  const named = nameObjects(figure, [object]);
  const drawn = named && frameAt(named, { step, seconds: Infinity })[object.id];
  if (!drawn) return;
  const targetsOf = targetsFor(named, step);
  const own = targetsOf(object)
    .flat()
    .find(({ objects }) => objects.length === 1);
  if (!own) return;
  const { x, y } = anchorOf([drawn]);
  const place = writePoint({ x: tidy(x + by.x), y: tidy(y + by.y) });
  const line = `${own.path}.glide_to(${place}, duration=0)`;
  for (const addition of additionsIn(named, step, line)) {
    if (stepsPlaying(addition).size === 1) yield addition.figure;
  }
}

function shiftedWhereSet(figure: Figure, object: FigureObject, by: Point): Figure | null {
  const call = object.settings.at(-1)?.call;
  if (!call) return null;
  const [before, last] = object.placements.slice(-2);
  const isShifted =
    last?.call.from === call.from && figure.program.source.startsWith(".shift(", call.to);
  const [to, shift] =
    isShifted && before
      ? [last.call.to, { x: last.x - before.x + by.x, y: last.y - before.y + by.y }]
      : [call.to, by];
  const next = edited(figure, [{ from: call.to, to, insert: `.shift${writePoint(shift)}` }]);
  return next && isOnlyPlaced(figure, next, object) ? next : null;
}

function setWhereMade(
  figure: Figure,
  object: FigureObject,
  changes: readonly Change[],
  by: Point,
): Figure | null {
  if (object.settings.length > 0) return null;
  const sizes = changes.filter(({ name, value }) => sizeOf(object, name) !== value);
  const written = sizes.map(({ name, value }) => `${name}=${writeValue("any", value)}`).join(", ");
  const call = `.${SET}(${written}).shift${writePoint(by)}`;
  const next = edited(figure, whereMade(figure, object, idsOf([object]))?.(call) ?? []);
  const same = next?.objects[object.id];
  const isSized = same && changes.every(({ name, value }) => sizeOf(same, name) === value);
  return isSized && isOnlyPlaced(figure, next, object) ? next : null;
}

function sizeOf(object: FigureObject, name: Setting): SettingValue | undefined {
  return settingOf([], object, name);
}

function isOnlyPlaced(before: Figure, after: Figure, object: FigureObject): boolean {
  const isAlone = changedBetween(before, after, idsOf([object]), true) === 0;
  return isAlone && after.objects[object.id]?.clips.length === object.clips.length;
}

function isStill({ x, y }: Point): boolean {
  return isNear(x, 0) && isNear(y, 0);
}

function cornerOf(figure: Figure, id: number, moment: Moment, { x, y }: Point): Point | null {
  const box = frameAt(figure, moment)[id]?.box;
  return box ? { x: box.x + (x * box.width) / 2, y: box.y + (y * box.height) / 2 } : null;
}
