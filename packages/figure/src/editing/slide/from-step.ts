import { frameAt } from "../../animation/frame";
import { canMove } from "../../language/moving";
import type { Box } from "../../objects/boxes";
import type { FigureObject } from "../../objects/object";
import type { Paint } from "../../objects/slide";
import type { Figure } from "../../run";
import { animateObjects, glideBy, recolorTo } from "./animations";
import type { Addition } from "./insert";
import { isNear, serialize } from "./positions";

type Seen = { box: Box; text: string; color: Paint; shape: string };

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
  const wanted = seenAt(after, after.objects, step);
  const seen = only ? seenAt(only.figure, only.figure.objects, step) : [];
  const isSame = wanted.every((each, index) => looksLike(each, seen[index]));
  return isSame ? only : null;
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
  const [then, now] = [before, after].map((figure) => seenAt(figure, picked, step)[0]);
  if (!then || !now) return null;
  if (now.color !== then.color) return recolorTo(before, picked, step, now.color, duration);
  if (now.text !== then.text) {
    return animateObjects(before, picked, "change_to", step, now.text, duration);
  }
  const isResized = (["width", "height"] as const).some(
    (length) => !isNear(now.box[length], then.box[length]),
  );
  const by = { x: now.box.x - then.box.x, y: now.box.y - then.box.y };
  return isResized ? null : glideBy(before, picked.filter(canMove), step, by, duration);
}

function seenAt(figure: Figure, picked: readonly FigureObject[], step: number): Seen[] {
  const frame = frameAt(figure, { step, seconds: Infinity });
  return picked.flatMap(({ id, parts: [first] }) => {
    const [whole, part] = [frame[id], frame[first?.id ?? id]];
    if (!whole?.visible || !part) return [];
    const { text, color } = part.look;
    return { box: whole.box, text, color, shape: serialize(whole.object.shape) };
  });
}

function looksLike(one: Seen, other: Seen | undefined): boolean {
  return (
    one.text === other?.text &&
    one.color === other.color &&
    one.shape === other.shape &&
    LENGTHS.every((length) => isNear(one.box[length], other.box[length], CLOSE))
  );
}
