import { frameAt } from "../../../animation/frame";
import { SET } from "../../../language/settings";
import { anchorOf } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Point } from "../../../objects/slide";
import { rotationOf, turned } from "../../../objects/turning";
import type { Figure } from "../../../run";
import { edited, writePoint } from "../../program/edits";
import { targetsFor } from "../../program/names";
import { whereMade } from "../../program/repeats";
import { writeValue } from "../../program/write";
import { nameObjects } from "../adding/groups";
import { additionsIn, stepsPlaying } from "../adding/insert";
import { dropAt } from "../moving/drops";
import { planAtOnce, planMoves } from "../moving/plan-move";
import { isNear } from "../moving/positions";
import { idsOf } from "../moving/units";
import { changedBetween, changeSettings, type Setup } from "./settings";
import { type Change, type Setting, settingOf, type SettingValue } from "./ways";

const STILL: Point = { x: 0, y: 0 };
const ROUNDING = 1e-3;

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
  if (shifted && isStill(offBy(shifted), ROUNDING)) return { figure: shifted, others: 0 };
  const plan = atOnce ? null : planMoves(resized.figure, [same], moment);
  const moves = atOnce ?? (plan?.ok && plan.others === 0 ? plan.moves : []);
  const moved = dropAt(moves, by);
  if (moved) return { figure: moved.figure, others: 0 };
  for (const placed of placedInStep(resized.figure, same, moment.step, by)) {
    const others = changedBetween(resized.figure, placed, idsOf([object]), true);
    if (isStill(offBy(placed), ROUNDING) && others === 0) return { figure: placed, others };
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
  const place = writePoint({ x: x + by.x, y: y + by.y });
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

function isStill({ x, y }: Point, tolerance?: number): boolean {
  return isNear(x, 0, tolerance) && isNear(y, 0, tolerance);
}

function cornerOf(figure: Figure, id: number, moment: Moment, { x, y }: Point): Point | null {
  const drawn = frameAt(figure, moment)[id];
  if (!drawn) return null;
  const { own, object } = drawn;
  const corner = { x: own.x + (x * own.width) / 2, y: own.y + (y * own.height) / 2 };
  return turned(corner, own, rotationOf(object.shape));
}
