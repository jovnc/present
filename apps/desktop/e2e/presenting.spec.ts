import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import {
  breakCapture,
  canCapture,
  focusedUrls,
  presentedUrls,
  presentingWindow,
} from "./helpers/presenting";
import { test } from "./setup";

const showWindows = !!process.env["CI"];

test("presents each step's page, then the end screen, and two Escs close it", async ({
  launch,
}) => {
  const app = await launch(fixture("two-pages.yaml"));
  const top = await presentingWindow(app);
  await top.addStyleTag({ content: "* { transition: none !important; }" });

  await expect.poll(() => presentedUrls(app)).toContainEqual(expect.stringMatching(/first\.html$/));
  if (showWindows)
    await expect.poll(() => focusedUrls(app)).toEqual([expect.stringMatching(/#\/presenting$/)]);

  await expect.poll(() => canCapture(app, "first.html")).toBe(true);
  await top.keyboard.press("ArrowRight");
  await expect(top.getByTestId("page-transition")).toBeVisible();
  await expect
    .poll(() => presentedUrls(app))
    .toContainEqual(expect.stringMatching(/second\.html$/));
  await expect(top.getByTestId("page-transition")).toBeHidden();

  await top.keyboard.press("ArrowRight");
  await expect(top.getByTestId("page-transition")).toBeVisible();
  await expect.poll(() => presentedUrls(app)).toContainEqual(expect.stringMatching(/first\.html$/));
  await expect(top.getByTestId("page-transition")).toBeHidden();

  await top.keyboard.press("ArrowRight");
  await expect(top.getByText("End", { exact: true }).locator("..")).toHaveCSS("opacity", "1");

  await top.keyboard.press("Escape");
  await expect(top.getByText("Esc to end · Enter to resume")).toHaveCSS("opacity", "1");

  const closed = top.waitForEvent("close");
  await top.keyboard.press("Escape").catch(() => undefined);
  await closed;
});

test("still changes the page when the one on screen can't be captured", async ({ launch }) => {
  const app = await launch(fixture("two-pages.yaml"));

  const top = await presentingWindow(app);
  await expect.poll(() => canCapture(app, "first.html")).toBe(true);
  await breakCapture(app, "first.html");

  await top.keyboard.press("ArrowRight");
  await expect
    .poll(() => presentedUrls(app))
    .toContainEqual(expect.stringMatching(/second\.html$/));
});

test("presents the unsaved figure step by step, and two Escs go back to the editor", async ({
  launch,
}) => {
  const app = await launch(fixture("two-steps.figure"));
  const editor = await editorIn(app);
  await editor.doubleClickThing();
  await editor.words.fill("Unsaved");

  const opening = presentingWindow(app);
  await editor.present();
  const top = await opening;
  await top.addStyleTag({ content: "* { transition: none !important; }" });
  const words = top.locator("svg text");
  const prompt = top.getByText("Esc to end · Enter to resume");
  await expect(words).toHaveText(["Unsaved"]);

  await editor.undo();
  await expect.poll(editor.code).toContain("First");
  await expect(words).toHaveText(["Unsaved"]);

  await top.mouse.click(100, 100);
  await expect(words).toHaveText(["Unsaved", "Second"]);
  await top.keyboard.press("ArrowLeft");
  await expect(words).toHaveText(["Unsaved"]);

  await top.keyboard.press("Escape");
  await expect(prompt).toHaveCSS("opacity", "1");
  await top.keyboard.press("ArrowRight");
  await expect(prompt).toHaveCSS("opacity", "0");
  await expect(words).toHaveText(["Unsaved"]);

  await top.keyboard.press("ArrowRight");
  await expect(words).toHaveText(["Unsaved", "Second"]);
  await top.keyboard.press("ArrowRight");
  await expect(top.getByText("End", { exact: true }).locator("..")).toHaveCSS("opacity", "1");

  await top.keyboard.press("Escape");
  await expect(prompt).toHaveCSS("opacity", "1");
  const closed = top.waitForEvent("close");
  await top.keyboard.press("Escape").catch(() => undefined);
  await closed;

  if (showWindows)
    await expect.poll(() => focusedUrls(app)).toEqual([expect.stringMatching(/#\/authoring$/)]);
  await editor.addBox();
  await expect(editor.things).toHaveCount(2);
});
