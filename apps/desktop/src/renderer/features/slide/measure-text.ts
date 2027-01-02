import { type Lettering, type Measure, ObjectKind } from "@present/figure";

export const TEXT_FONT = "system-ui, sans-serif";
export const CODE_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const PIXELS_PER_UNIT = 19.2;

export function fontOf({ kind, bold, italic, underline }: Lettering) {
  return {
    fontFamily: kind === ObjectKind.Code ? CODE_FONT : TEXT_FONT,
    fontWeight: bold ? 600 : 400,
    fontStyle: italic ? "italic" : "normal",
    textDecoration: underline ? "underline" : "none",
  };
}

const context = document.createElement("canvas").getContext("2d");
const widths = new Map<string, number>();

export const measureText: Measure = (text, size, lettering) => {
  const pixels = size * PIXELS_PER_UNIT;
  const { fontFamily, fontWeight, fontStyle } = fontOf(lettering);
  const font = `${fontStyle} ${fontWeight} ${pixels}px ${fontFamily}`;
  const key = `${font} ${text}`;
  let width = widths.get(key);
  if (width === undefined) {
    if (context) context.font = font;
    width = (context?.measureText(text).width ?? text.length * pixels) / PIXELS_PER_UNIT;
    widths.set(key, width);
  }
  return width;
};
