import { SLIDE_WIDTH } from "@present/figure";

const SLIDE_WIDTH_IN_PIXELS = 720;
const PIXELS_PER_UNIT = SLIDE_WIDTH_IN_PIXELS / SLIDE_WIDTH;

export function toFontSize(units: number): number {
  return Math.round(units * PIXELS_PER_UNIT);
}

export function fromFontSize(fontSize: number): number {
  return Math.round((fontSize / PIXELS_PER_UNIT) * 100) / 100;
}
