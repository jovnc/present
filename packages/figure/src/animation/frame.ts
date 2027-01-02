import { boundsOf, type Box, boxAlong, boxOf, type Measure, SLIDE_BOX } from "../objects/boxes";
import { ENTRANCES, isNumberChange } from "../objects/effects";
import { type Curve, curveOf, isLine } from "../objects/lines";
import { type Clip, FigureObject, type Moment } from "../objects/object";
import type { Lines, Look } from "../objects/shape";
import type { Paint } from "../objects/slide";
import { between, ease, hasReached, isHidden, numberAt, progressOf } from "./progress";

export type Blend<Kind> = { from: Kind; to: Kind; amount: number };

export type Drawn = {
  object: FigureObject;
  visible: boolean;
  look: Look;
  blends: { color?: Blend<Paint>; text?: Blend<string>; lines?: Blend<Lines | null> };
  pulse: { color: Paint; strength: number } | null;
  // `box` is upright, around what you see, and `own` is the box before it is turned.
  box: Box;
  own: Box;
  line: Curve | null;
};

export function inOrder(frame: readonly Drawn[]): Drawn[] {
  const layerOf = ({ object }: Drawn) => object.shape.layer;
  return frame.toSorted((one, other) => layerOf(one) - layerOf(other));
}

export function seenIn(frame: readonly Drawn[]): Drawn[] {
  return inOrder(frame.filter(({ visible, look }) => visible && look.opacity > 0));
}

export function frameAt(
  { objects, measure }: { objects: readonly FigureObject[]; measure: Measure },
  now: Moment,
): Drawn[] {
  const frame = new Map<FigureObject, Drawn>();
  const known = (object: FigureObject) => frame.get(object)?.own ?? SLIDE_BOX;
  for (const object of objects) {
    const { shape } = object;
    const drawn = { object, visible: isVisible(object, now), ...lookAt(object, now) };
    const lookOf = (other: FigureObject) =>
      other === object ? drawn.look : (frame.get(other)?.look ?? other.look);
    const line = isLine(shape) ? curveOf(shape, drawn.look, known) : null;
    const own = line ? boxAlong(line) : boxOf(object, lookOf, known, measure);
    const share = Math.min(1, ...endsFollowed(object).map((end) => shareSeen(frame.get(end))));
    drawn.visible &&= share > 0;
    drawn.look.opacity *= share;
    frame.set(object, { ...drawn, box: boundsOf(shape, own), own, line });
  }
  return [...frame.values()];
}

export function isShown(object: FigureObject, now: Moment): boolean {
  const { parts } = object;
  if (parts.length > 0) return parts.some((part) => isShown(part, now));
  const isOn = isVisible(object, now) && numberAt(object, "opacity", now) > 0;
  return isOn && endsFollowed(object).every((end) => isShown(end, now));
}

export function endsFollowed({ shape, clips }: FigureObject): FigureObject[] {
  if (!isLine(shape) || clips.some(isEntrance)) return [];
  return [shape.start, shape.end].filter((end) => end instanceof FigureObject);
}

function isVisible(object: FigureObject, now: Moment): boolean {
  const { made, parts } = object;
  if (parts.length > 0) return parts.some((part) => isShown(part, now));
  if (isHidden(object, now)) return false;
  return hasReached(entranceOf(object) ?? made, now);
}

export function entranceOf({ clips }: FigureObject): Clip | null {
  const first = clips.find(isEntrance);
  return first && "from" in first.change && first.change.from === 0 ? first : null;
}

function isEntrance({ change: { property } }: Clip): boolean {
  return ENTRANCES.some((effect) => effect === property);
}

function shareSeen(drawn: Drawn | undefined): number {
  if (!drawn || drawn.look.hidden) return 1;
  const { look, visible } = drawn;
  return visible ? ENTRANCES.reduce((share, effect) => share * look[effect], 1) : 0;
}

function lookAt({ clips, initial }: FigureObject, now: Moment) {
  const look = { ...initial };
  const blends: Drawn["blends"] = {};
  const hop = { x: 0, y: 0 };
  let pulse: Drawn["pulse"] = null;

  for (const clip of clips) {
    if (!hasReached(clip, now)) continue;
    const { change } = clip;
    const progress = progressOf(clip, now);
    const amount = ease(progress);
    const isDone = progress === 1;
    if (isNumberChange(change)) {
      look[change.property] = between(change, progress);
      continue;
    }
    switch (change.property) {
      case "pulse":
        pulse = isDone ? null : { color: change.color, strength: arc(progress) };
        break;
      case "hop":
        hop.x += isDone ? 0 : change.by.x * arc(amount);
        hop.y += isDone ? 0 : change.by.y * arc(amount);
        break;
      case "color":
        look.color = change.to;
        blends.color = isDone ? undefined : { ...change, amount };
        break;
      case "text":
        look.text = amount < 0.5 ? change.from : change.to;
        blends.text = isDone ? undefined : { ...change, amount };
        break;
      case "hidden":
        look.hidden = change.to;
        break;
      case "lines":
        look.lines = change.to;
        blends.lines = isDone ? undefined : { ...change, amount };
        break;
    }
  }
  look.x += hop.x;
  look.y += hop.y;
  return { look, blends, pulse };
}

function arc(progress: number): number {
  return Math.sin(Math.PI * progress);
}
