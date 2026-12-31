import type { ElectronApplication, Locator, Page } from "@playwright/test";
import messages from "@shared/i18n/en/authoring.json" with { type: "json" };

const { animations, canvas, elements, format, hidePanel, showPanel, timeline } = messages.Authoring;

export async function editorIn(app: ElectronApplication) {
  const page = await app.firstWindow();
  const things = page.locator("svg [data-object]");
  const bars = page.locator("[data-bar]");
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  return {
    things,
    bars,
    slide: page.getByRole("application", { name: canvas.slide }),
    timeline: page.getByRole("region", { name: timeline.title }),
    hidePanel: async () => {
      await button(hidePanel).click();
      await button(showPanel).waitFor();
    },
    code: async () => (await page.locator(".cm-line").allTextContents()).join("\n"),
    moveThing: () => drag(page, things, { x: 100, y: 0 }),
    paintRed: async () => {
      await things.click();
      await button(format.colors.RED).click();
    },
    stretchBar: () => drag(page, bars.locator("[data-edge=end]"), { x: 100, y: 0 }),
    addBox: () => button(elements.names.Box).click(),
    fadeIn: async () => {
      await page.keyboard.press("Escape");
      await things.click({ button: "right" });
      await page.getByRole("menuitem", { name: format.animate }).click();
      await page.getByRole("menuitem", { name: animations.fade_in }).click();
    },
    undo: () => chooseFromMenu(app, "CmdOrCtrl+Z"),
    save: () => chooseFromMenu(app, "CmdOrCtrl+S"),
  };
}

async function drag(page: Page, target: Locator, by: { x: number; y: number }) {
  await target.hover();
  const box = await target.boundingBox();
  if (!box) throw new Error("There is nothing to drag");
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + by.x, y + by.y, { steps: 5 });
  await page.mouse.up();
}

function chooseFromMenu(app: ElectronApplication, accelerator: string) {
  return app.evaluate(({ BrowserWindow, Menu }, keys) => {
    const items = Menu.getApplicationMenu()?.items.flatMap(({ submenu }) => submenu?.items ?? []);
    const item = items?.find((each) => each.accelerator === keys);
    if (!item) throw new Error(`No menu item uses ${keys}`);
    item.click(undefined, BrowserWindow.getAllWindows()[0]);
  }, accelerator);
}
