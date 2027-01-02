import { type Drawn, frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import { hasTypedWords } from "../../../objects/abilities";
import type { Measure } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import { ObjectKind } from "../../../objects/shape";
import type { Paint } from "../../../objects/slide";
import { fitWords } from "../../../objects/words";
import type { Figure } from "../../../run";
import { changeSettings, type Setup } from "./settings";

export type Style = {
  color?: Paint | undefined;
  solid?: boolean | undefined;
  dashed?: boolean | undefined;
  bold?: boolean | undefined;
  size?: number | undefined;
};

const NAMES = ["color", "solid", "dashed", "bold", "size"] as const;

export function styleOf(frame: readonly Drawn[], object: FigureObject, measure: Measure): Style {
  const { shape, parts } = object;
  const { id, shape: worded } = parts[0] ?? object;
  const look = frame[id]?.look;
  const hasWords = hasTypedWords(object) || shape.kind === ObjectKind.Table;
  return {
    color: look?.color,
    solid: "solid" in shape ? shape.solid : undefined,
    dashed: "dashed" in shape ? shape.dashed : undefined,
    bold: "bold" in shape && !("chart" in shape) ? shape.bold : undefined,
    size: hasWords ? hundredths(fitWords(worded, look?.text ?? "", measure).size) : undefined,
  };
}

export function changeStyle(
  figure: Figure,
  picked: readonly FigureObject[],
  moment: Moment,
  style: Style,
): (Setup & { base: Figure }) | null {
  const frame = frameAt(figure, moment);
  const changes = picked.flatMap((object) => {
    const now = styleOf(frame, object, figure.measure);
    return NAMES.flatMap((name) => {
      const value = style[name];
      if (value === undefined || now[name] === undefined || value === now[name]) return [];
      return { object: name === "size" ? wholeOf(object) : object, name, value };
    });
  });
  const setup = changeSettings(figure, changes, moment);
  const uncolored = changes.filter(({ name }) => name !== "color");
  const base = changeSettings(figure, uncolored, moment);
  return setup && base && { ...setup, base: base.figure };
}

function hundredths(size: number): number {
  return Math.round(size * 100) / 100;
}
