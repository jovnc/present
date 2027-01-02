import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import { focusedUrls, presentingWindow, showWindows } from "./helpers/presenting";
import { test } from "./setup";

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

test("presents from the step shown in the editor, with the steps before it a Back away", async ({
  launch,
}) => {
  const app = await launch(fixture("two-steps.figure"));
  const editor = await editorIn(app);
  await editor.goToStep(2);

  const opening = presentingWindow(app);
  const page = await app.firstWindow();
  await page.keyboard.press("ControlOrMeta+Alt+Enter");
  const top = await opening;
  const words = top.locator("svg text");
  await expect(words).toHaveText(["First", "Second"]);

  await top.keyboard.press("ArrowLeft");
  await expect(words).toHaveText(["First"]);
  await top.keyboard.press("ArrowRight");
  await expect(words).toHaveText(["First", "Second"]);
});
