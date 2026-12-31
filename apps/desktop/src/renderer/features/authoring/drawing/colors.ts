import { Color, type Drawn, isHex, type Paint } from "@present/figure";

export const COLORS: Record<Color, string> = {
  [Color.Ink]: "var(--slide-ink)",
  [Color.Gray]: "var(--slide-gray)",
  [Color.Red]: "var(--slide-red)",
  [Color.Orange]: "var(--slide-orange)",
  [Color.Yellow]: "var(--slide-yellow)",
  [Color.Green]: "var(--slide-green)",
  [Color.Teal]: "var(--slide-teal)",
  [Color.Blue]: "var(--slide-blue)",
  [Color.Purple]: "var(--slide-purple)",
  [Color.Pink]: "var(--slide-pink)",
};

export function colorOf({ look, blends: { color }, pulse }: Drawn): string {
  const base = color ? mix(paint(color.from), paint(color.to), color.amount) : paint(look.color);
  return pulse ? mix(base, paint(pulse.color), pulse.strength) : base;
}

export function paint(color: Paint): string {
  return isHex(color) ? color : COLORS[color];
}

function mix(from: string, to: string, amount: number): string {
  return `color-mix(in oklab, ${to} ${amount * 100}%, ${from})`;
}
