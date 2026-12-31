import { fail, FigureErrorCode } from "../errors";
import { Adjust, FigureObject } from "../objects/object";
import { type Look, ObjectKind, type PlannedChange } from "../objects/shape";
import type { Point } from "../objects/slide";
import { type AnimationName, ANIMATIONS } from "./animations";
import { canMove, groupOf, moveChanges, recordPlacement, toPlace, wholeOf } from "./moving";
import type { Run } from "./run";
import { positionIn } from "./series";
import { readArguments } from "./signature";
import type { Arguments } from "./values";

type InPlace = Exclude<AnimationName, "glide_to" | "swap">;

export function animate(
  name: Exclude<AnimationName, "swap">,
  objects: FigureObject[],
  args: Arguments,
  run: Run,
): (object: FigureObject) => void {
  return name === "glide_to" ? glide(objects, args, run) : playInPlace(name, args, run);
}

function glide(objects: FigureObject[], args: Arguments, run: Run) {
  const read = readArguments("glide_to", ANIMATIONS.glide_to.takes, args);
  const { place, side, gap, shift, ...timing } = read;
  if (!objects.every(canMove)) fail(args.at, { code: FigureErrorCode.MovesWithOthers });
  const by = toPlace(groupOf(objects, run), place, side, gap, run);
  return (object: FigureObject) => {
    const { x, y } = object.look;
    const to = { x: x + by.x + (shift?.x ?? 0), y: y + by.y + (shift?.y ?? 0) };
    run.timeline.play([{ object, changes: moveChanges(to) }], timing, args.at);
    recordPlacement(object, args.at, Adjust.Glide, place, [side, gap, shift?.x, shift?.y], run);
  };
}

function playInPlace(name: InPlace, args: Arguments, run: Run) {
  const { timing, changes } = ANIMATIONS[name].read(name, args);
  return (object: FigureObject) => {
    const targets = object.parts.length > 0 ? object.parts : [object];
    const animated = targets.map((target) => ({ object: target, changes: changes(target) }));
    run.timeline.play(animated, timing, args.at);
    if (name === "change_to") run.spend(args.at, object.look.text.length);
  };
}

const TALLEST_HOP = 5;

export function swap(items: FigureObject[], args: Arguments, run: Run) {
  const { first, second, ...timing } = readArguments("swap", ANIMATIONS.swap.takes, args);
  const [from = 0, to = 0] = [first, second].map((index) =>
    Number(positionIn(BigInt(items.length), index, args.at)),
  );
  const [one, other] = [items[from], items[to]];
  if (!one || !other || one === other) return;
  items[from] = other;
  items[to] = one;

  const bars =
    one.shape.kind === ObjectKind.Bar &&
    other.shape.kind === ObjectKind.Bar &&
    wholeOf(one) === wholeOf(other);
  if (!bars && !(canMove(one) && canMove(other))) {
    fail(args.at, { code: FigureErrorCode.MovesWithOthers });
  }
  if (bars) {
    const { parts } = wholeOf(one);
    parts[one.look.slot] = other;
    parts[other.look.slot] = one;
  }
  const placements = [one.placements.at(-1), other.placements.at(-1)] as const;
  const moves = [
    bars ? slotChange(other.look) : moveChanges(other.look),
    bars ? slotChange(one.look) : moveChanges(one.look),
  ] as const;
  const hop = bars ? { x: 0, y: -TALLEST_HOP } : hopBetween(one.look, other.look);
  const [over, under] = from < to ? [0, 1] : [1, 0];
  run.timeline.play(
    [one, other].map((object, index) => {
      const changes = [...(moves[index] ?? [])];
      if (index === over) changes.push({ property: "hop", by: hop });
      if (index === under && !bars) changes.push({ property: "hop", by: { x: -hop.x, y: -hop.y } });
      return { object, changes };
    }),
    timing,
    args.at,
  );
  const now = run.timeline.now();
  if (placements[1]) one.placements.push({ ...placements[1], ...now, asked: [] });
  if (placements[0]) other.placements.push({ ...placements[0], ...now, asked: [] });
}

function slotChange({ slot }: Look): PlannedChange[] {
  return [{ property: "slot", to: slot }];
}

function hopBetween(from: Point, to: Point): Point {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const distance = Math.hypot(x, y) || 1;
  const height = Math.min(TALLEST_HOP, distance / 2);
  const upward = x < 0 ? -1 : 1;
  return { x: (upward * y * height) / distance, y: (-upward * x * height) / distance };
}
