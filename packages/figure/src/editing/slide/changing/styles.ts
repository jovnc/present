import { type Drawn, frameAt } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import { hasTypedWords, takesColor } from "../../../objects/abilities";
import type { Measure } from "../../../objects/boxes";
import type { FigureObject, Moment } from "../../../objects/object";
import { type Has, STYLE_NAMES, type StyleName } from "../../../objects/properties";
import { ObjectKind, type Shape } from "../../../objects/shape";
import type { Paint } from "../../../objects/slide";
import { fitWords } from "../../../objects/words";
import type { Figure } from "../../../run";
import { changeSettings, type Setup } from "./settings";

type Styles = Has<StyleName> & { color: Paint };

export type Style = { [Name in keyof Styles]?: Styles[Name] | undefined };

export function styleOf(frame: readonly Drawn[], object: FigureObject, measure: Measure): Style {
  const { shape, parts } = object;
  const { id, shape: worded } = parts[0] ?? object;
  const look = frame[id]?.look;
  const hasWords = hasTypedWords(object) || shape.kind === ObjectKind.Table;
  return {
    color: takesColor(object) ? look?.color : undefined,
    ...("chart" in shape ? {} : ownStylesOf(shape)),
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

function ownStylesOf(shape: Shape): Partial<Has<Exclude<StyleName, "size">>>;
function ownStylesOf(shape: Partial<Record<string, unknown>>): Record<string, unknown> {
  const names = STYLE_NAMES.filter((name) => name !== "size" && name in shape);
  return Object.fromEntries(names.map((name) => [name, shape[name]]));
}

function namesIn(style: Style): (keyof Style)[];
function namesIn(style: Style): string[] {
  return Object.keys(style);
}

function hundredths(size: number): number {
  return Math.round(size * 100) / 100;
}
