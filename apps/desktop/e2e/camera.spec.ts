import { join } from "node:path";

import { expect } from "@playwright/test";

import { test } from "./launch";

const fixture = join(import.meta.dirname, "fixtures/camera.yaml");

test("moves the page to each step's camera, and back", async ({ launch }) => {
  const app = await launch(fixture);
  const pageTransform = () =>
    app.evaluate(async ({ webContents }) => {
      const page = webContents
        .getAllWebContents()
        .find((contents) => contents.getURL().endsWith("tall.html"));
      return page?.executeJavaScript("document.documentElement.style.transform") ?? null;
    });

  const top = await app.waitForEvent("window", {
    predicate: (page) => page.url().endsWith("#/presenting"),
  });

  await expect.poll(pageTransform).toBe("translate(0px, 0px) scale(1)");

  await top.keyboard.press("ArrowRight");
  await expect.poll(pageTransform).toBe("translate(0px, -2160px) scale(2)");

  await top.keyboard.press("ArrowRight");
  await expect.poll(pageTransform).toBe("translate(0px, -2160px) scale(1)");

  await top.keyboard.press("ArrowRight");
  await expect.poll(pageTransform).toBe("translate(0px, -2160px) scale(2)");

  await top.keyboard.press("ArrowLeft");
  await expect.poll(pageTransform).toBe("translate(0px, -2160px) scale(1)");
});
