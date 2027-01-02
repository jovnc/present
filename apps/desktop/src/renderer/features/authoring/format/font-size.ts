import { SLIDE_WIDTH } from "@present/figure";

const GOOGLE_SLIDES_WIDTH = 720;
const PER_UNIT = GOOGLE_SLIDES_WIDTH / SLIDE_WIDTH;

export function toFontSize(units: number): number {
  return Math.round(units * PER_UNIT);
}

export function fromFontSize(fontSize: number): number {
  return Math.round((fontSize / PER_UNIT) * 100) / 100;
}
