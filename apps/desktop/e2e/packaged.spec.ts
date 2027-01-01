import { type ChildProcessByStdio, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createInterface } from "node:readline";
import type { Readable } from "node:stream";

import { type Browser, expect, test } from "@playwright/test";

import { fixture } from "./helpers/fixture";

type PackagedApp = ChildProcessByStdio<null, null, Readable>;

const executables: Partial<Record<NodeJS.Platform, string>> = {
  darwin: "Present.app/Contents/MacOS/Present",
  win32: "Present.exe",
  linux: "Present",
};
const executable = join(
  import.meta.dirname,
  `../out/Present-${process.platform}-${process.arch}`,
  executables[process.platform] ?? "",
);

test.skip(
  !process.env["CI"] && !process.env["PRESENT_TEST_PACKAGED"],
  "To test the packaged app, run `pnpm desktop build` and set PRESENT_TEST_PACKAGED=1",
);

test("the packaged app opens a figure", async ({ playwright }, testInfo) => {
  expect(existsSync(executable), `${executable} is missing. Run pnpm desktop build`).toBe(true);
  const settings = testInfo.outputPath("settings");
  await mkdir(settings, { recursive: true });
  const figure = fixture("box.figure");

  const app = spawn(
    executable,
    ["--remote-debugging-port=0", `--user-data-dir=${settings}`, figure],
    { stdio: ["ignore", "ignore", "pipe"], timeout: 25_000, killSignal: "SIGKILL" },
  );
  const exited = new Promise((resolve) => app.once("exit", resolve));
  let browser: Browser | undefined;
  try {
    browser = await playwright.chromium.connectOverCDP(await debuggingUrl(app));
    const [context] = browser.contexts();
    const page = context?.pages()[0] ?? (await context?.waitForEvent("page"));
    if (!page) throw new Error("The packaged app has no window");

    await expect(page.locator("svg [data-object]")).toHaveCount(1);
    await expect(page.locator("[data-bar]")).toHaveCount(1);
    const code = (await page.locator(".cm-line").allTextContents()).join("\n");
    const saved = (await readFile(figure, "utf8")).replaceAll("\r\n", "\n");
    expect(code.trim()).toBe(saved.trim());
  } finally {
    await browser?.close();
    app.kill("SIGKILL");
    await exited;
  }
});

// The packaged app's fuses turn off --inspect, which Playwright's own Electron launcher needs.
async function debuggingUrl(app: PackagedApp): Promise<string> {
  const output: string[] = [];
  for await (const line of createInterface({ input: app.stderr })) {
    const url = /^DevTools listening on (ws:\S+)/.exec(line)?.[1];
    if (url) {
      app.stderr.resume();
      return url;
    }
    output.push(line);
  }
  throw new Error(`The packaged app closed before it was ready:\n${output.join("\n")}`);
}
