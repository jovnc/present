import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { writeFigure } from "./figure.service";

// Saving over a file starts PowerShell, which can take seconds.
const SAVE_LIMIT = 20_000;
vi.setConfig({ testTimeout: SAVE_LIMIT + 2000 });

const EVERYONE = "*S-1-1-0";
const ME = userInfo().username;

describe.runIf(process.platform === "win32")("writeFigure in a shared Windows folder", () => {
  let folder = "";
  let path = "";
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "figure-"));
    path = join(folder, "title.figure");
    icacls(folder, "/grant", `${EVERYONE}:(OI)(CI)R`);
    await writeFile(path, "original");
  });
  afterEach(() => rm(folder, { recursive: true }));

  it("keeps the access an ordinary file inherits", async () => {
    const before = icacls(path);
    await writeFigure(path, "new");
    expect(icacls(path)).toBe(before);
  });

  it("keeps a private file private", async () => {
    icacls(path, "/inheritance:r", "/grant:r", `${ME}:F`);
    const before = icacls(path);
    await writeFigure(path, "new");
    expect(icacls(path)).toBe(before);
    expect(await readFile(path, "utf8")).toBe("new");
  });

  it("lets nobody else open, move or delete the draft during a save", async () => {
    const saving = writeFigure(path, "new");
    const findDraft = async () => (await readdir(folder)).find((name) => name.endsWith(".tmp"));
    const draft = join(folder, await vi.waitUntil(findDraft, { interval: 1, timeout: SAVE_LIMIT }));
    await expect(readFile(draft)).rejects.toThrow(/EBUSY|EPERM|EACCES/);
    await expect(rename(draft, join(folder, "taken"))).rejects.toThrow(/EBUSY|EPERM|EACCES/);
    await expect(rm(draft)).rejects.toThrow(/EBUSY|EPERM|EACCES/);

    await saving;
    expect(await readFile(path, "utf8")).toBe("new");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it("keeps a file private when it was moved in from a private folder", async () => {
    const own = join(folder, "private");
    await mkdir(own);
    icacls(own, "/inheritance:r", "/grant:r", `${ME}:(OI)(CI)F`);
    await writeFile(join(own, "title.figure"), "original");
    await rename(join(own, "title.figure"), path);
    const before = icacls(path);

    await writeFigure(path, "new");
    expect(icacls(path)).toBe(before.replaceAll("(I)", ""));
  });
});

// Runs icacls and returns what it lists, without the path.
function icacls(path: string, ...options: string[]): string {
  const listed = execFileSync("icacls", [path, ...options], {
    encoding: "utf8",
    windowsHide: true,
  });
  return listed.replace(path, "").replaceAll(/\s+/g, " ");
}
