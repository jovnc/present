import { _electron as electron, expect, test } from "@playwright/test";

test("shows app info from the main process", async () => {
  const app = await electron.launch({ args: ["."] });
  try {
    const window = await app.firstWindow();

    await window.getByRole("button", { name: "Show app info" }).click();

    await expect(window.getByText(/v\d+\.\d+\.\d+ on /)).toBeVisible();
  } finally {
    await app.close();
  }
});
