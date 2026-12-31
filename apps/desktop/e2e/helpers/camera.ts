import type { ElectronApplication, Page } from "@playwright/test";

/**
 * The colour in the middle of the screen, with the presenting window's top layer drawn over the
 * page. The limits leave room for the small shifts between displays.
 */
export async function colourSeen(app: ElectronApplication, name: string) {
  const pixel = await middlePixel(app, name);
  if (!pixel) return null;
  const { red, green, blue } = pixel;
  if (green < 32) {
    if (isFull(red) && isGone(blue)) return "red";
    if (isFull(blue) && isGone(red)) return "blue";
    if (isHalf(red) && isHalf(blue)) return "half red, half blue";
  }
  return `rgb(${[red, green, blue].map(Math.round).join(", ")})`;
}

const isGone = (part: number) => part < 12;
const isHalf = (part: number) => part > 64 && part < 192;
const isFull = (part: number) => part > 220;

function middlePixel(app: ElectronApplication, name: string) {
  return app.evaluate(async ({ webContents }, file) => {
    const middleOf = async (ending: string) => {
      const page = webContents.getAllWebContents().find((each) => each.getURL().endsWith(ending));
      const image = await page?.capturePage().catch(() => null);
      if (!image || image.isEmpty()) return null;
      const { width, height } = image.getSize();
      const middle = { x: Math.floor(width / 2), y: Math.floor(height / 2), width: 1, height: 1 };
      return [...image.crop(middle).toBitmap()];
    };

    const page = await middleOf(file);
    const top = await middleOf("#/presenting");
    if (!page || !top) return null;
    const uncovered = 1 - (top[3] ?? 0) / 255;
    const [blue = 0, green = 0, red = 0] = page.map((part, i) => (top[i] ?? 0) + part * uncovered);
    return { red, green, blue };
  }, name);
}

/** Freezes the window's animations as they start, so that a slow machine can't miss one. */
export async function holdAnimations(app: ElectronApplication, window: Page) {
  const devtools = await app.context().newCDPSession(window);
  await devtools.send("Animation.enable");
  await devtools.send("Animation.setPlaybackRate", { playbackRate: 0 });

  return {
    count: () => window.evaluate(() => document.getAnimations().length),
    goHalfway: () =>
      window.evaluate(() => {
        for (const animation of document.getAnimations()) {
          animation.currentTime = Number(animation.effect?.getComputedTiming().endTime) / 2;
        }
      }),
    release: async () => {
      await devtools.send("Animation.setPlaybackRate", { playbackRate: 1 });
      await devtools.detach();
    },
  };
}
