export const SLIDE_WIDTH = 100;
export const SLIDE_HEIGHT = 56.25;

export type Point = { x: number; y: number };

export const CENTER: Point = { x: 50, y: 28 };

export enum Color {
  Ink = "INK",
  Gray = "GRAY",
  Red = "RED",
  Orange = "ORANGE",
  Yellow = "YELLOW",
  Green = "GREEN",
  Teal = "TEAL",
  Blue = "BLUE",
  Purple = "PURPLE",
  Pink = "PINK",
}

export type HexColor = `#${string}`;

export type Paint = Color | HexColor;

const HEX = /^#(?:[\da-f]{3}){1,2}$/i;

export function isHex(text: string): text is HexColor {
  return HEX.test(text);
}

export enum Side {
  Top = "TOP",
  Up = "UP",
  Bottom = "BOTTOM",
  Down = "DOWN",
  Left = "LEFT",
  Right = "RIGHT",
}

export const DIRECTIONS: Record<Side, Point> = {
  [Side.Top]: { x: 0, y: -1 },
  [Side.Up]: { x: 0, y: -1 },
  [Side.Bottom]: { x: 0, y: 1 },
  [Side.Down]: { x: 0, y: 1 },
  [Side.Left]: { x: -1, y: 0 },
  [Side.Right]: { x: 1, y: 0 },
};
