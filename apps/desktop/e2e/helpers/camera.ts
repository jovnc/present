import type { ElectronApplication, Page } from "@playwright/test";

/**
 * The colour in the middle of the screen, with the presenting window's top layer drawn over the
 * page. Colours are only told apart roughly because each display shifts them a little.
 */
export function colourSeen(app: ElectronApplication, name: string) {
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
    if (green > 100) return "neither";
    if (red > blue * 4) return "red";
    if (blue > red * 4) return "blue";
    return "red and blue";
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
