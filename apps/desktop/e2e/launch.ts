import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { type ElectronApplication, test as base } from "@playwright/test";

type Launch = (file: string) => Promise<ElectronApplication>;

export const test = base.extend<{ launch: Launch }>({
  launch: async ({ playwright }, use, testInfo) => {
    const settings = testInfo.outputPath("settings");
    await mkdir(settings, { recursive: true });
    await writeFile(join(settings, "settings.json"), JSON.stringify({ showCode: true }));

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

export async function exit(app: ElectronApplication) {
  await app.evaluate(({ app: running }) => running.exit()).catch(() => undefined);
  await app.close().catch(() => undefined);
}
