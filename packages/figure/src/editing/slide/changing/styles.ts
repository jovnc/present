import { type Drawn, frameAt } from "../../../animation/frame";
import { TEXT_STYLE_NAMES } from "../../../language/catalogue";
import { wholeOf } from "../../../language/moving";
import { hasTypedWords } from "../../../objects/abilities";
import type { Measure } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import { ObjectKind, type Shape, type TextStyle } from "../../../objects/shape";
import type { Paint } from "../../../objects/slide";
import { fitWords } from "../../../objects/words";
import type { Figure } from "../../../run";
import { changeSettings, type Setup } from "./settings";

type Styles = TextStyle & {
  color: Paint;
  solid: boolean;
  dashed: boolean;
  size: number;
};

export type Style = { [Name in keyof Styles]?: Styles[Name] | undefined };

export function styleOf(frame: readonly Drawn[], object: FigureObject, measure: Measure): Style {
  const { shape, parts } = object;
  const { id, shape: worded } = parts[0] ?? object;
  const look = frame[id]?.look;
  const hasWords = hasTypedWords(object) || shape.kind === ObjectKind.Table;
  return {
    color: look?.color,
    solid: "solid" in shape ? shape.solid : undefined,
    dashed: "dashed" in shape ? shape.dashed : undefined,
    ...("chart" in shape ? {} : textStyleOf(shape)),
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
    return namesIn(style).flatMap((name) => {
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

function textStyleOf(shape: Shape): Partial<TextStyle>;
function textStyleOf(shape: Partial<Record<string, unknown>>): Record<string, unknown> {
  const names = TEXT_STYLE_NAMES.filter((name) => name in shape);
  return Object.fromEntries(names.map((name) => [name, shape[name]]));
}

function namesIn(style: Style): (keyof Style)[];
function namesIn(style: Style): string[] {
  return Object.keys(style);
}

function hundredths(size: number): number {
  return Math.round(size * 100) / 100;
}
