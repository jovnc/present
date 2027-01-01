import { frameAt, isShown } from "../../../animation/frame";
import { canMove } from "../../../language/moving";
import { type Box, union } from "../../../objects/boxes";
import type { FigureObject } from "../../../objects/object";
import type { Paint, Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import type { Addition } from "../adding/insert";
import { linesJoining, removeObjects } from "../adding/remove";
import { changeSetting } from "../changing/settings";
import { dropEach } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { isNear, serialize } from "../moving/positions";
import { animateObjects, glideBy, recolorTo } from "./animations";

type Seen = {
  box: Box;
  ends: readonly Point[];
  text: string;
  color: Paint;
  opacity: number;
  shape: string;
};

const LENGTHS = ["x", "y", "width", "height"] as const;
const CLOSE = 0.1;

export function onlyFromStep(
  before: Figure,
  after: Figure,
  picked: readonly FigureObject[],
  step: number,
  duration?: number,
): Addition | null {
  const only = changeFrom(before, after, picked, step, duration);
  const isRight =
    only && looksAlike(after, only.figure, step) && !changesEarlier(before, only.figure, step);
  return isRight ? only : null;
}

export function inEveryStep(
  before: Figure,
  after: Figure,
  picked: readonly FigureObject[],
  step: number,
): Figure | null {
  const moment = { step, seconds: Infinity };
  const change = changeBetween(before, after, picked, step);
  if (!change) return null;
  const { color, text, byOf } = change;
  const own = sameIn(before, picked);
  const setup =
    color === undefined
      ? text !== undefined && changeSetting(before, own, moment, "text", text)
      : changeSetting(before, own, moment, "color", color);
  const plan = setup ? null : planMoves(before, own, moment);
  const next = setup || (plan?.ok ? dropEach(plan.moves, ({ id }) => byOf([id])) : null);
  return next && looksAlike(after, next.figure, step) ? next.figure : null;
}

export function changesEarlier(before: Figure, after: Figure, step: number): boolean {
  return Array.from({ length: step }).some(
    (_, earlier) => looksOf(before, earlier) !== looksOf(after, earlier),
  );
}

export function goneFromStep(
  figure: Figure,
  picked: readonly FigureObject[],
  step: number,
  duration?: number,
): Figure | null {
  const wasShown = (object: FigureObject) => isSeenBefore(object, step);
  const kept = picked.filter(wasShown);
  if (kept.length === 0 || !kept.every((each) => isSeen(each, step))) return null;
  const fade = (now: Figure, objects: readonly FigureObject[]) =>
    animateObjects(now, objects, "fade_out", step, "", duration)?.figure ?? null;
  const faded = fade(figure, kept);
  if (!faded) return null;
  const lines = linesJoining(figure, picked);
  const left = sameIn(faded, lines.filter(wasShown)).filter((line) => isSeen(line, step));
  const hidden = left.length > 0 ? fade(faded, left) : faded;
  const added = [...picked, ...lines].filter((object) => !wasShown(object));
  const gone =
    hidden && added.length > 0
      ? removeObjects(hidden, sameIn(hidden, added), { step, seconds: Infinity })
      : hidden;
  return gone && !changesEarlier(figure, gone, step) ? gone : null;
}

function changeFrom(
  before: Figure,
  after: Figure,
  picked: readonly FigureObject[],
  step: number,
  duration?: number,
): Addition | null {
  if (step === 0) return null;
  const [earlier, changed] = [before, after].map((figure) => seenAt(figure, picked, step - 1));
  if (JSON.stringify(earlier) === JSON.stringify(changed)) return null;
  const change = changeBetween(before, after, picked, step);
  if (!change) return null;
  const { color, text, byOf } = change;
  if (color !== undefined) return recolorTo(before, picked, step, color, duration);
  if (text !== undefined) return animateObjects(before, picked, "change_to", step, text, duration);
  const moved = picked.filter((object) => canMove(object) && !isStill(byOf([object.id])));
  return moved.length > 0 ? glideBy(before, moved, step, byOf, duration) : null;
}

function changeBetween(
  before: Figure,
  after: Figure,
  picked: readonly FigureObject[],
  step: number,
) {
  const [old = [], next = []] = [before, after].map((figure) => seenAt(figure, picked, step));
  const changed = old.findIndex(
    ({ color, text }, index) => color !== next[index]?.color || text !== next[index]?.text,
  );
  const [then, now] = [old, next].map((seen) => seen[Math.max(0, changed)]);
  if (!then || !now || old.length !== next.length) return null;
  return {
    color: now.color === then.color ? undefined : now.color,
    text: now.text === then.text ? undefined : now.text,
    byOf: (ids: readonly number[]): Point => {
      const [start, end] = [boxAround(before, ids, step), boxAround(after, ids, step)];
      return { x: end.x - start.x, y: end.y - start.y };
    },
  };
}

function sameIn(figure: Figure, objects: readonly FigureObject[]): FigureObject[] {
  return objects.flatMap(({ id }) => figure.objects[id] ?? []);
}

function boxAround(figure: Figure, ids: readonly number[], step: number): Box {
  const frame = frameAt(figure, { step, seconds: Infinity });
  return union(ids.flatMap((id) => frame[id]?.box ?? []));
}

function isSeen(object: FigureObject, step: number): boolean {
  return isShown(object, { step, seconds: Infinity });
}

function isSeenBefore(object: FigureObject, step: number): boolean {
  const clips = [object, ...object.parts].flatMap((each) => each.clips);
  return (
    Array.from({ length: step }).some((_, earlier) => isSeen(object, earlier)) ||
    clips.some(
      (clip) =>
        clip.step < step &&
        isShown(object, { step: clip.step, seconds: clip.seconds + clip.duration }),
    )
  );
}

function isStill({ x, y }: Point): boolean {
  return isNear(x, 0) && isNear(y, 0);
}

function looksOf(figure: Figure, step: number): string {
  return seenAt(figure, figure.objects, step)
    .map((seen) => JSON.stringify(seen))
    .toSorted()
    .join();
}

function looksAlike(one: Figure, other: Figure, step: number): boolean {
  const wanted = seenAt(one, one.objects, step);
  const seen = seenAt(other, other.objects, step);
  return wanted.every((each, index) => looksLike(each, seen[index]));
}

function seenAt(figure: Figure, picked: readonly FigureObject[], step: number): Seen[] {
  const frame = frameAt(figure, { step, seconds: Infinity });
  return picked.flatMap(({ id, parts: [first] }) => {
    const [whole, part] = [frame[id], frame[first?.id ?? id]];
    if (!whole?.visible || !part) return [];
    const { text, color, opacity } = part.look;
    const ends = whole.line?.ends ?? [];
    return { box: whole.box, ends, text, color, opacity, shape: serialize(whole.object.shape) };
  });
}

function looksLike(one: Seen, other: Seen | undefined): boolean {
  return (
    one.text === other?.text &&
    one.color === other.color &&
    one.shape === other.shape &&
    LENGTHS.every((length) => isNear(one.box[length], other.box[length], CLOSE)) &&
    one.ends.every(({ x, y }, index) => {
      const end = other.ends[index];
      return end && isNear(x, end.x, CLOSE) && isNear(y, end.y, CLOSE);
    })
  );
}
