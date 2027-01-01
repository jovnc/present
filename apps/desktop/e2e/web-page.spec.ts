import { copyFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { type ElectronApplication, expect } from "@playwright/test";

import { editorIn } from "./helpers/editor";
import { fixture } from "./helpers/fixture";
import {
  breakCapture,
  focusedUrls,
  pageUnder,
  pageViewUnder,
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

test("lets a page read files in the figure's folder and no others", async ({ launch }) => {
  const app = await launch(fixture("two-pages.figure"));
  await expect.poll(async () => (await pageUnder(app, "authoring"))?.file).toBe("first.html");

  const outside = pathToFileURL(import.meta.filename).href;
  expect(await canPageRead(app, "second.html")).toBe(true);
  expect(await canPageRead(app, outside)).toBe(false);
  expect(await canPageRead(app, "..%2Fweb-page.spec.ts")).toBe(false);
});

test("plays a step that follows one whose page can't be shown", async ({ launch }, testInfo) => {
  const folder = testInfo.outputPath("talk");
  await mkdir(folder, { recursive: true });
  await copyFile(fixture("first.html"), join(folder, "first.html"));
  await copyFile(fixture("second.html"), join(folder, "second.html"));
  const steps = ["first.html", "missing.html", "second.html"].map((page) => `WebPage("${page}")`);
  await writeFile(join(folder, "talk.figure"), `${steps.join("\nstep()\n")}\n`);

  const app = await launch(join(folder, "talk.figure"));
  const editor = await editorIn(app);
  const shown = () => expect.poll(async () => (await pageUnder(app, "authoring"))?.file);

  await shown().toBe("first.html");
  await editor.playStep(3);
  await shown().toBe("second.html");
});

test("shows a page once its file is there and the window is in front again", async ({
  launch,
}, testInfo) => {
  const folder = testInfo.outputPath("talk");
  await mkdir(folder, { recursive: true });
  const app = await launch(join(folder, "new.figure"));
  const editor = await editorIn(app);
  await editor.typeCode('WebPage("late.html")');
  await expect(editor.slide.getByRole("alert")).toBeVisible();

  await copyFile(fixture("first.html"), join(folder, "late.html"));
  await app.evaluate(({ BaseWindow }) => BaseWindow.getAllWindows()[0]?.emit("focus"));
  await expect(editor.slide.getByRole("alert")).toBeHidden();
  await expect(editor.slide.getByTestId("page-cover")).toBeHidden();
});

test("asks for a typed web address when typing pauses, not at every key", async ({
  launch,
}, testInfo) => {
  const app = await launch(testInfo.outputPath("new.figure"));
  const editor = await editorIn(app);
  const asked = await blockWeb(app);

  await editor.typeCode('WebPage("https://example.com/report")');
  await expect.poll(asked).toEqual(["https://example.com/report"]);
});

async function canPageRead(app: ElectronApplication, url: string) {
  const view = await pageViewUnder(app, "authoring");
  return view.evaluate(async (page, asked): Promise<unknown> => {
    const script = `fetch(${JSON.stringify(asked)}).then(({ ok }) => ok, () => false)`;
    return page?.webContents.executeJavaScript(script);
  }, url);
}

async function blockWeb(app: ElectronApplication) {
  const asked = await app.evaluateHandle(({ session }) => {
    const urls: string[] = [];
    session.fromPartition("presenting-pages").webRequest.onBeforeRequest(({ url }, respond) => {
      urls.push(url);
      respond({ cancel: true });
    });
    return urls;
  });
  return () => asked.jsonValue();
}

function edgesOf({ x, y, width, height }: Record<"x" | "y" | "width" | "height", number>) {
  return [x, y, x + width, y + height];
}
