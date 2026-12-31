import { mkdir } from "node:fs/promises";

import { type ElectronApplication, test as base } from "@playwright/test";

import { exit } from "./teardown";

type Launch = (file: string) => Promise<ElectronApplication>;

export const test = base.extend<{ launch: Launch }>({
  launch: async ({ playwright }, use, testInfo) => {
    const settings = testInfo.outputPath("settings");
    await mkdir(settings, { recursive: true });

    const { _electron: electron } = playwright;
    const apps: ElectronApplication[] = [];
    await use(async (file) => {
      const app = await electron.launch({
        args: [".", `--user-data-dir=${settings}`, file],
      });
      apps.push(app);
      return app;
    });
    await Promise.all(apps.map(exit));
  },
});
