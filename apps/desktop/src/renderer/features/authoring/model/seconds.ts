export const SHORTEST = 0.1;

export function inHundredths(seconds: number): number {
  return Math.round(seconds * 100) / 100;
}
