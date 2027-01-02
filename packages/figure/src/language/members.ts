import { fail, FigureErrorCode } from "../errors";
import { can } from "../objects/abilities";
import { FigureObject } from "../objects/object";
import type { Span } from "../syntax/tree";
import { animate, swap } from "./animate";
import { type AnimationName, ANIMATIONS, isAnimation, supports } from "./animations";
import { isPlacement, type PlacementName, PLACEMENTS } from "./catalogue";
import { canMove, groupOf, placeBy, toEdge, toPlace } from "./moving";
import { bulkCost, type Run } from "./run";
import { SET, setter, settingsOf } from "./settings";
import { readArguments } from "./signature";
import { type Arguments, Callable, Tuple, type Value } from "./values";

const LAG = { type: "nonNegative", default: 0, by: "name" } as const;
const MOST_VISITS = 10_000;

export function objectMember(owner: Value, name: string, at: Span, run: Run): Value | null {
  const objects = objectsIn(owner, () => run.spend(at));
  if (!objects) return null;
  const attribute = owner instanceof FigureObject ? attributeOf(owner, name) : null;
  if (attribute !== null) return attribute;
  if (name === "hide") {
    return new Callable({}, (args) => {
      readArguments(name, {}, args);
      for (const object of objects.flatMap((each) => [each, ...each.parts])) {
        const change = { property: "hidden", from: object.look.hidden, to: true } as const;
        run.timeline.jump({ object, changes: [change] }, args.at);
      }
      return owner;
    });
  }
  if (name === SET) {
    const fixed = objects.find(({ shape }) => Object.keys(settingsOf([shape.kind])).length === 0);
    if (fixed) fail(at, { code: FigureErrorCode.MemberUnknown, name, kind: fixed.shape.kind });
    return setter(owner, objects, run);
  }
  if (!isAnimation(name) && !isPlacement(name)) return null;
  for (const { parts, look } of objects) run.spend(at, parts.length + bulkCost(look.text.length));

  if (name === "swap") {
    const items = swappable(owner);
    if (!items) return null;
    return new Callable(ANIMATIONS.swap.takes, (args) => {
      swap(items, args, run);
      return owner;
    });
  }
  const unsupported = objects.find((object) => !supports(object.shape.kind, name));
  if (unsupported) {
    fail(at, { code: FigureErrorCode.MemberUnknown, name, kind: unsupported.shape.kind });
  }
  if (isPlacement(name)) {
    return new Callable(PLACEMENTS[name], (args) => {
      place(name, objects, args, run);
      return owner;
    });
  }
  const isOne = owner instanceof FigureObject;
  const isGroup = !isOne || (owner.parts.length > 0 && name !== "glide_to");
  const { takes } = ANIMATIONS[name];
  const grouped = { ...takes, lag: LAG };
  return new Callable(isGroup ? grouped : takes, (args) => {
    if (isOne && !(isGroup && args.named.has("lag"))) {
      animate(name, objects, args, run)(owner);
      return owner;
    }
    const { lag } = readArguments(name, grouped, args);
    const named = new Map([...args.named].filter(([setting]) => setting !== "lag"));
    const animated = isOne ? owner.parts : objects;
    const play = animate(name, animated, { ...args, named }, run);
    run.timeline.together(lag, () => animated.forEach(play));
    return owner;
  });
}

export function animationsOn(owner: Value): AnimationName[] {
  const objects = objectsIn(owner) ?? [];
  return Object.keys(ANIMATIONS)
    .filter(isAnimation)
    .filter((name) =>
      name === "swap"
        ? (swappable(owner) ?? []).length > 1
        : objects.every(
            (object) =>
              supports(object.shape.kind, name) && (name !== "glide_to" || canMove(object)),
          ),
    );
}

export function objectsIn(value: Value, onVisit = () => {}): FigureObject[] | null {
  const objects: FigureObject[] = [];
  const open = [[value].values()];
  for (let visits = 0; visits < MOST_VISITS; visits += 1) {
    const next = open.at(-1)?.next();
    if (!next) return objects;
    if (next.done) {
      open.pop();
      continue;
    }
    onVisit();
    const each = next.value;
    if (each instanceof FigureObject) objects.push(each);
    else if (each instanceof Tuple) open.push([...each.items].values());
    else if (Array.isArray(each)) open.push(each.values());
    else return null;
  }
  return null;
}

function attributeOf({ shape, look }: FigureObject, name: string): Value | null {
  if (name === "value" && "value" in shape) return shape.value;
  return name === "text" && can(shape.kind, "hasWords") ? look.text : null;
}

function swappable(owner: Value): FigureObject[] | null {
  if (owner instanceof FigureObject) {
    return supports(owner.shape.kind, "swap") ? owner.parts : null;
  }
  return Array.isArray(owner) && isRow(owner) ? owner : null;
}

function isRow(items: Value[]): items is FigureObject[] {
  return items.every((item) => item instanceof FigureObject);
}

function place(name: PlacementName, objects: FigureObject[], args: Arguments, run: Run) {
  const { at } = args;
  if (!objects.every(canMove)) fail(at, { code: FigureErrorCode.MovesWithOthers });
  const group = groupOf(objects, run);
  switch (name) {
    case "to_edge": {
      const { edge, gap } = readArguments(name, PLACEMENTS[name], args);
      return placeBy(group, toEdge(group, edge, gap), at, null, [edge, gap], run);
    }
    case "next_to": {
      const { other, side, gap } = readArguments(name, PLACEMENTS[name], args);
      return placeBy(group, toPlace(group, other, side, gap, run), at, other, [side, gap], run);
    }
    case "move_to": {
      const { place: target } = readArguments(name, PLACEMENTS[name], args);
      return placeBy(group, toPlace(group, target, undefined, 0, run), at, target, [], run);
    }
    case "shift":
      break;
  }
  const by = readArguments(name, PLACEMENTS[name], args);
  return placeBy(group, by, at, undefined, [by.x, by.y], run);
}
