import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import {
  breakCapture,
  focusedUrls,
  pageUnder,
  presentingWindow,
  showWindows,
} from "./helpers/presenting";
import { test } from "./setup";

const VIEWS = [
  "translate(0px, 0px) scale(1)",
  "translate(0px, -2160px) scale(2)",
  "translate(0px, -2160px) scale(1)",
  "translate(0px, -2160px) scale(2)",
];

test("shows each step's view of the page in the editor, then presents the same views", async ({
  launch,
}) => {
  const app = await launch(fixture("camera.figure"));
  const editor = await editorIn(app);
  const shown = (route: "authoring" | "presenting") =>
    expect.poll(async () => (await pageUnder(app, route))?.transform);

  for (const [index, view] of VIEWS.entries()) {
    await editor.goToStep(index + 1);
    await shown("authoring").toBe(view);
  }
  await editor.goToStep(1);
  await shown("authoring").toBe(VIEWS[0]);
  await editor.addBox();
  await expect(editor.things).toHaveCount(1);

  const opening = presentingWindow(app);
  await editor.present();
  const top = await opening;
  await shown("presenting").toBe(VIEWS[0]);
  for (const view of VIEWS.slice(1)) {
    await top.keyboard.press("ArrowRight");
    await shown("presenting").toBe(view);
  }
  await top.keyboard.press("ArrowLeft");
  await shown("presenting").toBe(VIEWS[2]);
  await shown("authoring").toBe(VIEWS[0]);
});

test("brings in each step's page in the editor and when presenting", async ({ launch }) => {
  const app = await launch(fixture("two-pages.figure"));
  const editor = await editorIn(app);
  const shown = (route: "authoring" | "presenting") =>
    expect.poll(async () => (await pageUnder(app, route))?.file);

  await shown("authoring").toBe("first.html");
  await editor.goToStep(2);
  await shown("authoring").toBe("second.html");

  const opening = presentingWindow(app);
  await editor.present();
  const top = await opening;
  await shown("presenting").toBe("first.html");
  for (const file of ["second.html", "first.html"]) {
    await top.keyboard.press("ArrowRight");
    await expect(top.getByTestId("page-transition")).toBeVisible();
    await shown("presenting").toBe(file);
    await expect(top.getByTestId("page-transition")).toBeHidden();
  }
  if (showWindows)
    await expect.poll(() => focusedUrls(app)).toEqual([expect.stringMatching(/#\/presenting$/)]);
});

test("adds a web page from the panel, scrolls to its end, then deletes it", async ({
  launch,
}, testInfo) => {
  const folder = testInfo.outputPath("talk");
  await mkdir(folder, { recursive: true });
  await copyFile(fixture("tall.html"), join(folder, "tall.html"));
  await copyFile(fixture("box.figure"), join(folder, "talk.figure"));
  const app = await launch(join(folder, "talk.figure"));
  const editor = await editorIn(app);
  const page = () => pageUnder(app, "authoring");

  await editor.addWebPage("tall.html");
  await expect.poll(page).toMatchObject({ file: "tall.html", isVisible: true });
  await editor.slide.hover();
  await (await app.firstWindow()).mouse.wheel(0, 9999);
  await expect.poll(editor.code).toContain("tall.jump_to(BOTTOM)");
  await expect.poll(page).toMatchObject({ transform: VIEWS[2] });
  await editor.deletePicked();
  await expect.poll(page).toMatchObject({ isVisible: false });
  await expect(editor.things).toHaveCount(1);
  expect(await editor.code()).not.toContain("tall");
});

test("still changes the page when the one on screen can't be captured", async ({ launch }) => {
  const app = await launch(fixture("two-pages.figure"));
  const editor = await editorIn(app);
  const opening = presentingWindow(app);
  await editor.present();
  const top = await opening;
  const shown = expect.poll(async () => (await pageUnder(app, "presenting"))?.file);
  await shown.toBe("first.html");
  const refusedCaptures = await breakCapture(app, "presenting");

  await top.keyboard.press("ArrowRight");
  await shown.toBe("second.html");
  expect(await refusedCaptures()).toBeGreaterThan(0);
});

test("keeps the page exactly under the slide as the room for it changes", async ({ launch }) => {
  const app = await launch(fixture("camera.figure"));
  const editor = await editorIn(app);
  const isUnderSlide = async () => {
    const page = await pageUnder(app, "authoring");
    const slide = await editor.slidePlace();
    if (!page || !slide) return false;
    const edges = edgesOf(slide);
    return edgesOf(page.place).every((edge, side) => Math.abs(edge - edges[side]!) < 1);
  };

  await expect.poll(isUnderSlide).toBe(true);
  await editor.hidePanel();
  await expect.poll(isUnderSlide).toBe(true);
  await app.evaluate(({ BaseWindow }) => BaseWindow.getAllWindows()[0]?.setSize(1000, 620));
  await expect.poll(isUnderSlide).toBe(true);
});

test("says why a page can't be shown, and shows no page the script doesn't have", async ({
  launch,
}, testInfo) => {
  const folder = testInfo.outputPath("talk");
  await mkdir(folder, { recursive: true });
  await copyFile(fixture("first.html"), join(folder, "other.html"));
  await writeFile(join(folder, "talk.figure"), 'WebPage("report.html")\n');

  const app = await launch(join(folder, "talk.figure"));
  const editor = await editorIn(app);
  const reason = '"report.html" isn\'t next to this figure.';
  await expect(editor.slide.getByText(reason)).toBeVisible();
  const opening = presentingWindow(app);
  await editor.present();
  const top = await opening;
  await expect(top.getByText(reason)).toBeVisible();

  for (const window of [top, await app.firstWindow()]) {
    const refused = window.evaluate('window.api.showPage("other.html")');
    await expect(refused).rejects.toThrow("isn't in the presentation");
  }
});

function edgesOf({ x, y, width, height }: Record<"x" | "y" | "width" | "height", number>) {
  return [x, y, x + width, y + height];
}
