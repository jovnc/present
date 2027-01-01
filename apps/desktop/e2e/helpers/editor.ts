import type { ElectronApplication, Locator, Page } from "@playwright/test";
import messages from "@shared/i18n/en/authoring.json" with { type: "json" };

const {
  animations,
  canvas,
  code,
  elements,
  format,
  hidePanel,
  notices,
  present,
  showPanel,
  timeline,
} = messages.Authoring;

export async function editorIn(app: ElectronApplication) {
  const page = await app.firstWindow();
  const things = page.locator("svg [data-object]");
  const bars = page.locator("[data-bar]");
  const button = (name: string) => page.getByRole("button", { name, exact: true });

  return {
    things,
    bars,
    slide: page.getByRole("application", { name: canvas.slide }),
    slidePlace: () =>
      page.getByRole("application", { name: canvas.slide }).locator("svg").first().boundingBox(),
    timeline: page.getByRole("region", { name: timeline.title }),
    formatPanel: page.getByRole("tabpanel", { name: format.title }),
    words: page.getByRole("application", { name: canvas.slide }).getByRole("textbox"),
    openCode: () => page.getByRole("tab", { name: code.title }).click(),
    selectThing: () => things.last().click(),
    doubleClickThing: () => things.dblclick({ delay: 50 }),
    hidePanel: async () => {
      await button(hidePanel).click();
      await button(showPanel).waitFor();
    },
    code: async () => (await page.locator(".cm-line").allTextContents()).join("\n"),
    typeCode: async (text: string) => {
      await page.getByRole("tab", { name: code.title }).click();
      await page.locator(".cm-content").click();
      await page.keyboard.press("ControlOrMeta+A");
      await page.keyboard.type(text, { delay: 50 });
    },
    moveThing: () => dragBy(page, things.last(), 100),
    paintRed: async () => {
      await things.click();
      await button(format.colors.RED).click();
    },
    stretchBar: () => dragBy(page, bars.locator("[data-edge=end]"), 100),
    connectBoxes: async () => {
      await things.first().click();
      const dots = page.locator("[data-handle*=connect]");
      await drag(page, dots.first(), await centerOf(things.last()));
    },
    clickTopDot: async () => {
      await things.first().click();
      const dots = page.locator("[data-handle*=connect]");
      await dots.first().waitFor();
      const tops = await dots.evaluateAll((all) => all.map((dot) => dot.getBoundingClientRect().y));
      await dots.nth(tops.indexOf(Math.min(...tops))).click();
    },
    addBox: async () => {
      await button(elements.names.Box).click();
      const slide = page.getByRole("application", { name: canvas.slide });
      const { x, y } = await centerOf(slide);
      await drag(page, slide, { x: x + 160, y: y + 90 });
    },
    fadeIn: async () => {
      await page.keyboard.press("Escape");
      await things.click({ button: "right" });
      await page.getByRole("menuitem", { name: format.animate }).click();
      await page.getByRole("menuitem", { name: animations.fade_in }).click();
    },
    goToStep: (step: number) => button(timeline.stepName.replace("{step}", String(step))).click(),
    playStep: async (step: number) => {
      const scene = page.locator(`[data-step="${step - 1}"]`);
      await scene.hover();
      await scene.getByRole("button", { name: timeline.playStep }).click();
    },
    changeEveryStep: () => button(notices.changeEveryStep).click(),
    present: () => button(present).click(),
    undo: () => chooseFromMenu(app, "CmdOrCtrl+Z"),
    save: () => chooseFromMenu(app, "CmdOrCtrl+S"),
  };
}

async function dragBy(page: Page, target: Locator, across: number) {
  await target.hover();
  const { x, y } = await centerOf(target);
  await drag(page, target, { x: x + across, y });
}

async function drag(page: Page, target: Locator, to: { x: number; y: number }) {
  await target.hover();
  const from = await centerOf(target);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(to.x, to.y, { steps: 5 });
  await page.mouse.up();
}

async function centerOf(target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error("There is nothing to drag");
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

function chooseFromMenu(app: ElectronApplication, accelerator: string) {
  return app.evaluate(({ BaseWindow, Menu }, keys) => {
    const items = Menu.getApplicationMenu()?.items.flatMap(({ submenu }) => submenu?.items ?? []);
    const item = items?.find((each) => each.accelerator === keys);
    if (!item) throw new Error(`No menu item uses ${keys}`);
    const [oldest] = BaseWindow.getAllWindows().toSorted((one, other) => one.id - other.id);
    item.click(undefined, oldest);
  }, accelerator);
}
