import { defineConfig } from "@playwright/test";

process.env["PRESENT_HIDE_WINDOWS"] = process.env["CI"] ? "" : "1";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env["CI"],
  retries: process.env["CI"] ? 1 : 0,
  reporter: process.env["CI"] ? "github" : "list",
  use: { trace: "retain-on-failure" },
});
