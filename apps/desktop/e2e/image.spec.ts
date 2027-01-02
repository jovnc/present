import { mkdir, readdir, rename } from "node:fs/promises";
import { join } from "node:path";

import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import { presentingWindow } from "./helpers/presenting";
import { test } from "./setup";
import { exit } from "./teardown";

test("keeps a picture beside a new figure, and shows it after reopening and when presenting", async ({
  launch,
}, testInfo) => {
  const folder = testInfo.outputPath("talk");
  await mkdir(folder, { recursive: true });
  const file = join(folder, "new.figure");
  const app = await launch(file);
  const editor = await editorIn(app);
  await editor.addImage(fixture("photo.png"));
  await expect(editor.images).toHaveCount(1);

  await editor.save();
  await expect
    .poll(() => readdir(join(folder, "images")).catch(() => []))
    .toEqual([expect.stringMatching(/^photo-.+\.png$/)]);
  await exit(app);

  const moved = testInfo.outputPath("moved");
  await rename(folder, moved);
  const again = await launch(join(moved, "new.figure"));
  const reopened = await editorIn(again);
  await expect(reopened.images).toHaveCount(1);

  const opening = presentingWindow(again);
  await reopened.present();
  const top = await opening;
  await expect(top.locator("svg image")).toBeVisible();
});
