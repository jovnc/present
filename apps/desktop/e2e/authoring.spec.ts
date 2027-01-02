import { readFile } from "node:fs/promises";

import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import { test } from "./setup";
import { exit } from "./teardown";

const edits = [
  {
    does: "picking a colour in the Format panel",
    edit: "paintRed",
    writes: /Box\(.*color=RED.*\)/,
  },
  {
    does: "stretching a bar on the timeline",
    edit: "stretchBar",
    writes: /fade_in\(duration=/,
  },
] as const;

for (const { does, edit, writes } of edits) {
  test(`${does} changes the code, and undo puts it back`, async ({ launch }) => {
    const editor = await editorIn(await launch(fixture("box.figure")));
    await expect(editor.things).not.toHaveCount(0);
    const before = await editor.code();

    await editor[edit]();
    await expect.poll(editor.code).toMatch(writes);

    await editor.undo();
    await expect.poll(editor.code).toBe(before);
  });
}

test("moves a thing from a later step on, then in every step, and undo takes back each", async ({
  launch,
}) => {
  const editor = await editorIn(await launch(fixture("steps.figure")));
  await editor.goToStep(2);
  const before = await editor.code();

  await editor.moveThing();
  await expect.poll(editor.code).toMatch(/at=\(50, 28\)\)\s*step\(\)\s*box\.glide_to/);
  const fromHere = await editor.code();

  await editor.changeEveryStep();
  await expect.poll(editor.code).toMatch(/at=\((?!50,)[\d.]+, 28\)\)\s*step\(\)\s*$/);

  await editor.undo();
  await expect.poll(editor.code).toBe(fromHere);
  await editor.undo();
  await expect.poll(editor.code).toBe(before);
});

test("keeps a new figure's things, animations and pictures after saving and reopening", async ({
  launch,
}, testInfo) => {
  const file = testInfo.outputPath("new.figure");
  const app = await launch(file);
  const editor = await editorIn(app);
  await expect(editor.things).toHaveCount(0);

  await editor.addBox();
  await expect(editor.things).toHaveCount(1);
  await editor.fadeIn();
  await expect(editor.bars).toHaveCount(1);
  await editor.addImage(fixture("photo.png"));
  await expect(editor.images).toHaveCount(1);
  const code = await editor.code();

  await editor.save();
  await expect.poll(() => readFile(file, "utf8").catch(() => null)).toBe(code);
  await exit(app);

  const reopened = await editorIn(await launch(file));
  await expect(reopened.things).toHaveCount(2);
  await expect(reopened.bars).toHaveCount(1);
  await expect(reopened.images).toHaveCount(1);
});
