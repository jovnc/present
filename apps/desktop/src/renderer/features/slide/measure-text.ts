import { Face, type Measure } from "@present/figure";

export const TEXT_FONT = "system-ui, sans-serif";
export const CODE_FONT = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
export const PIXELS_PER_UNIT = 19.2;

const FONTS: Record<Face, (pixels: number) => string> = {
  [Face.Plain]: (pixels) => `${pixels}px ${TEXT_FONT}`,
  [Face.Bold]: (pixels) => `600 ${pixels}px ${TEXT_FONT}`,
  [Face.Code]: (pixels) => `${pixels}px ${CODE_FONT}`,
};

const context = document.createElement("canvas").getContext("2d");
const widths = new Map<string, number>();

export const measureText: Measure = (text, size, face) => {
  const pixels = size * PIXELS_PER_UNIT;
  const font = FONTS[face](pixels);
  const key = `${font} ${text}`;
  let width = widths.get(key);
  if (width === undefined) {
    if (context) context.font = font;
    width = (context?.measureText(text).width ?? text.length * pixels) / PIXELS_PER_UNIT;
    widths.set(key, width);
  }
  return width;
};
