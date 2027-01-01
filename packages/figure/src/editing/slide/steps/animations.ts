import { frameAt } from "../../../animation/frame";
import { type AnimationName, TIMING } from "../../../language/animations";
import { animationsOn } from "../../../language/members";
import { anchorOf } from "../../../objects/boxes";
import type { FigureObject } from "../../../objects/object";
import type { Paint, Point } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { writeNumber, writePoint } from "../../program/edits";
import { type Target, targetsFor, widestTargets } from "../../program/names";
import { writeValue } from "../../program/write";
import { nameObjects } from "../adding/groups";
import { addAnimation, type Addition, settingsFor } from "../adding/insert";
import { tidy } from "../moving/drops";

export function animateObjects(
  figure: Figure,
  picked: readonly FigureObject[],
  name: AnimationName,
  step: number,
  words: string,
  duration?: number,
): Addition | null {
  return animateWith(figure, picked, name, step, (named, { objects }) =>
    lasting(settingsFor(named, name, step, objects, words), duration),
  );
}

export function glideBy(
  figure: Figure,
  picked: readonly FigureObject[],
  step: number,
  byOf: (ids: readonly number[]) => Point,
  duration?: number,
): Addition | null {
  return animateWith(figure, picked, "glide_to", step, (named, { objects }) => {
    const frame = frameAt(named, { step, seconds: Infinity });
    const { x, y } = anchorOf(objects.flatMap(({ id }) => frame[id] ?? []));
    const by = byOf(objects.map(({ id }) => id));
    return lasting(writePoint({ x: tidy(x + by.x), y: tidy(y + by.y) }), duration);
  });
}

export function recolorTo(
  figure: Figure,
  picked: readonly FigureObject[],
  step: number,
  color: Paint,
  duration?: number,
): Addition | null {
  return animateWith(figure, picked, "recolor", step, () =>
    lasting(writeValue("color", color), duration),
  );
}

function lasting(settings: string, duration: number = TIMING.duration.default): string {
  const time = duration === TIMING.duration.default ? "" : `duration=${writeNumber(duration)}`;
  return [settings, time].filter(Boolean).join(", ");
}

export function animateWith(
  figure: Figure,
  picked: readonly FigureObject[],
  name: AnimationName,
  step: number,
  write: (figure: Figure, target: Target) => string,
): Addition | null {
  const named = nameObjects(figure, picked);
  const targets = named && targetsOver(named, picked, step);
  return targets && addAnimation(named, name, step, targets, (target) => write(named, target));
}

export function animationsFor(
  figure: Figure,
  picked: readonly FigureObject[],
  step: number,
): readonly AnimationName[] {
  const [target, ...others] = targetsOver(figure, picked, step) ?? [];
  if (target && others.length === 0) return target.animations;
  const [only, ...rest] = picked;
  const animations = animationsOn(only && rest.length === 0 ? only : [...picked]);
  return animations.filter((name) => name !== "swap");
}

function targetsOver(
  figure: Figure,
  picked: readonly FigureObject[],
  step: number,
): Target[] | null {
  const targetsOf = targetsFor(figure, step);
  return widestTargets(new Set(picked.map(({ id }) => id)), (id) => {
    const object = figure.objects[id];
    return object ? targetsOf(object).flat() : [];
  });
}
