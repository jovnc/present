import type { ElectronApplication } from "@playwright/test";

export async function exit(app: ElectronApplication) {
  await app.evaluate(({ app: running }) => running.exit()).catch(() => undefined);
  await app.close().catch(() => undefined);
}
