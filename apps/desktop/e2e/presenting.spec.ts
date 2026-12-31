import { expect } from "@playwright/test";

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
