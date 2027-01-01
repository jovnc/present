const PAINT_TIMEOUT_MS = 100;

export function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function nextPaint() {
  return Promise.race([
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    delay(PAINT_TIMEOUT_MS),
  ]);
}
