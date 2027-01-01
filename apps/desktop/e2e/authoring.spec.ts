import { readFile, writeFile } from "node:fs/promises";

import { expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import { test } from "./setup";
import { exit } from "./teardown";

const edits = [
  {
    does: "moving a thing on the slide",
    figure: "box.figure",
    edit: "moveThing",
    writes: /Box\(at=\((?!50,)[\d.]+, 28\)\)/,
  },
  {
    does: "picking a colour in the Format panel",
    figure: "box.figure",
    edit: "paintRed",
    writes: /Box\(.*color=RED.*\)/,
  },
  {
    does: "stretching a bar on the timeline",
    figure: "box.figure",
    edit: "stretchBar",
    writes: /fade_in\(duration=/,
  },
  {
    does: "dragging from one box to another",
    figure: "boxes.figure",
    edit: "connectBoxes",
    writes: /Arrow\(web, api\)/,
  },
  {
    does: "clicking a dot above a box",
    figure: "boxes.figure",
    edit: "clickTopDot",
    writes: /Arrow\(web, \(25, (1?\d|2[0-7])(\.\d+)?\)\)/,
  },
] as const;

for (const { does, figure, edit, writes } of edits) {
  test(`${does} changes the code, and undo puts it back`, async ({ launch }) => {
    const editor = await editorIn(await launch(fixture(figure)));
    await expect(editor.things).not.toHaveCount(0);
    const before = await editor.code();

    await editor[edit]();
    await expect.poll(editor.code).toMatch(writes);

    await editor.undo();
    await expect.poll(editor.code).toBe(before);
  });
}

test("moves a thing from a later step on, until told to change every step", async ({ launch }) => {
  const editor = await editorIn(await launch(fixture("steps.figure")));
  await editor.goToStep(2);

  await editor.moveThing();
  await expect.poll(editor.code).toMatch(/at=\(50, 28\)\)\s*step\(\)\s*box\.glide_to/);

  await editor.changeEveryStep();
  await expect.poll(editor.code).toMatch(/at=\((?!50,)[\d.]+, 28\)\)\s*step\(\)\s*$/);
});

test("keeps the indentation of code on the slide", async ({ launch }, testInfo) => {
  const file = testInfo.outputPath("indented.figure");
  await writeFile(file, 'Code("""\nx\n    x\n""")\n');
  const editor = await editorIn(await launch(file));
  const lines = editor.slide.locator("text > tspan");
  await expect(lines).toHaveCount(2);

  const [flush = 0, indented = 0] = await lines.evaluateAll((all) =>
    all.map((line) => (line as SVGTSpanElement).getComputedTextLength()),
  );
  expect(indented / flush).toBeCloseTo(5, 1);
});

test("keeps the timeline under the slide when the side panel is hidden", async ({ launch }) => {
  const editor = await editorIn(await launch(fixture("box.figure")));
  await editor.hidePanel();

  const slide = await editor.slide.boundingBox();
  const timeline = await editor.timeline.boundingBox();
  expect(timeline?.y).toBeGreaterThanOrEqual((slide?.y ?? 0) + (slide?.height ?? Infinity));
});

test("selecting a thing opens the Format panel when the side panel is showing the code", async ({
  launch,
}) => {
  const editor = await editorIn(await launch(fixture("box.figure")));
  await editor.openCode();
  await expect(editor.formatPanel).toBeHidden();

  await editor.selectThing();
  await expect(editor.formatPanel).toBeVisible();
});

test("moving a selected chart by one of its bars keeps the side panel hidden", async ({
  launch,
}) => {
  const editor = await editorIn(await launch(fixture("chart.figure")));
  await editor.selectThing();
  await editor.hidePanel();
  const before = await editor.code();

  await editor.moveThing();
  await expect.poll(editor.code).not.toBe(before);
  await expect(editor.formatPanel).toBeHidden();
});

test("adding a thing opens the Format panel when the side panel is hidden", async ({
  launch,
}, testInfo) => {
  const editor = await editorIn(await launch(testInfo.outputPath("new.figure")));
  await editor.hidePanel();

  await editor.addBox();
  await expect(editor.formatPanel).toBeVisible();
  await expect(editor.things).toHaveCount(1);
});

test("double-clicking a thing edits its words when the side panel is hidden", async ({
  launch,
}) => {
  const editor = await editorIn(await launch(fixture("box.figure")));
  await editor.hidePanel();

  await editor.doubleClickThing();
  await expect(editor.formatPanel).toBeVisible();
  await expect(editor.words).toBeFocused();
  await expect(editor.things).toHaveCount(1);
});

test("keeps a new figure's things and animations after saving and reopening", async ({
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
  const code = await editor.code();

  await editor.save();
  await expect.poll(() => readFile(file, "utf8").catch(() => null)).toBe(code);
  await exit(app);

  const reopened = await editorIn(await launch(file));
  await expect(reopened.things).toHaveCount(1);
  await expect(reopened.bars).toHaveCount(1);
});
