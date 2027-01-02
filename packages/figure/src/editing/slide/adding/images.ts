const PIXELS_PER_UNIT = 7.2;
const WIDEST = 48;
const TALLEST = 30;
const LEAST = 0.01;

export function fitImage(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1 / PIXELS_PER_UNIT, WIDEST / width, TALLEST / height);
  return { width: hundredths(width * scale), height: hundredths(height * scale) };
}

function hundredths(length: number): number {
  return Math.max(LEAST, Math.round(length * 100) / 100);
}
