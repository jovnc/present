import { join } from "node:path";

import { _electron as electron, type ElectronApplication, expect, test } from "@playwright/test";

const fixture = join(import.meta.dirname, "fixtures/two-pages.yaml");
const showWindows = !!process.env["CI"];

test("presents each step's page, then the end screen, and two Escs close it", async () => {
  const app = await electron.launch({
    args: [".", fixture],
    env: { ...process.env, PRESENT_HIDE_WINDOWS: showWindows ? "" : "1" },
  });
  const presentedUrls = () =>
    app.evaluate(({ webContents }) => webContents.getAllWebContents().map((page) => page.getURL()));

  const focusedUrls = () =>
    app.evaluate(({ webContents }) =>
      webContents
        .getAllWebContents()
        .filter((page) => page.isFocused())
        .map((page) => page.getURL()),
    );

  try {
    const top = await app.waitForEvent("window", {
      predicate: (page) => page.url().endsWith("#/present"),
    });
    await top.addStyleTag({ content: "* { transition: none !important; }" });

    await expect.poll(presentedUrls).toContainEqual(expect.stringMatching(/first\.html$/));
    if (showWindows) await expect.poll(focusedUrls).toEqual([expect.stringMatching(/#\/present$/)]);

    await expect.poll(() => canCapture(app)).toBe(true);
    await top.keyboard.press("ArrowRight");
    await expect(top.getByTestId("page-change")).toBeVisible();
    await expect.poll(presentedUrls).toContainEqual(expect.stringMatching(/second\.html$/));
    await expect(top.getByTestId("page-change")).toBeHidden();

    await top.keyboard.press("ArrowRight");
    await expect(top.getByTestId("page-change")).toBeVisible();
    await expect.poll(presentedUrls).toContainEqual(expect.stringMatching(/first\.html$/));
    await expect(top.getByTestId("page-change")).toBeHidden();

    await top.keyboard.press("ArrowRight");
    await expect(top.getByText("End", { exact: true }).locator("..")).toHaveCSS("opacity", "1");

    await top.keyboard.press("Escape");
    await expect(top.getByText("Esc to end · Enter to resume")).toHaveCSS("opacity", "1");

    const closed = top.waitForEvent("close");
    await top.keyboard.press("Escape").catch(() => undefined);
    await closed;
  } finally {
    await app.close().catch(() => undefined);
  }
});

test("still changes the page when the one on screen can't be captured", async () => {
  const app = await electron.launch({
    args: [".", fixture],
    env: { ...process.env, PRESENT_HIDE_WINDOWS: showWindows ? "" : "1" },
  });

  try {
    const top = await app.waitForEvent("window", {
      predicate: (page) => page.url().endsWith("#/present"),
    });
    await expect.poll(() => canCapture(app)).toBe(true);
    await app.evaluate(({ webContents }) => {
      const page = webContents
        .getAllWebContents()
        .find((contents) => contents.getURL().endsWith("first.html"));
      if (page) page.capturePage = () => Promise.reject(new Error("UnknownVizError"));
    });

    await top.keyboard.press("ArrowRight");
    await expect
      .poll(() =>
        app.evaluate(({ webContents }) =>
          webContents.getAllWebContents().map((page) => page.getURL()),
        ),
      )
      .toContainEqual(expect.stringMatching(/second\.html$/));
  } finally {
    await app.close().catch(() => undefined);
  }
});

function canCapture(app: ElectronApplication) {
  return app.evaluate(async ({ webContents }) => {
    const page = webContents
      .getAllWebContents()
      .find((contents) => contents.getURL().endsWith("first.html"));
    const image = await page?.capturePage().catch(() => null);
    return image?.isEmpty() === false;
  });
}
