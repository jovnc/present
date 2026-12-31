import { expect } from "@playwright/test";

import { fixture } from "./helpers/fixture";
import { presentingWindow, transformOf } from "./helpers/presenting";
import { test } from "./setup";

test("moves the page to each step's camera, and back", async ({ launch }) => {
  const app = await launch(fixture("camera.yaml"));
  const pageTransform = () => transformOf(app, "tall.html");

  const top = await presentingWindow(app);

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
