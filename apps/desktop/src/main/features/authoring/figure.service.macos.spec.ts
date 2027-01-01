import { execFileSync } from "node:child_process";
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { writeFigure } from "./figure.service";

describe.runIf(process.platform === "darwin")("writeFigure in a shared macOS folder", () => {
  let folder = "";
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "figure-"));
    const shared = "everyone allow read,list,search,file_inherit,directory_inherit";
    execFileSync("/bin/chmod", ["+a", shared, folder]);
  });
  afterEach(() => rm(folder, { recursive: true }));

  it.each([
    { figure: "an existing figure", original: "original" },
    { figure: "a new figure", original: null },
  ])("keeps the draft of $figure private from the start", async ({ original }) => {
    const path = join(folder, "title.figure");
    if (original !== null) await writeFile(path, original);
    const saving = writeFigure(path, "new");
    const findDraft = async () =>
      (await readdir(folder, { recursive: true })).find((name) => basename(name) === "draft");
    const draft = await vi.waitUntil(findDraft, { interval: 1 });
    const staging = join(folder, dirname(draft));
    expect(accessOf(staging)).toMatch(/^drwx------\S*$/);
    // Changing access updates only ctime, so these match only if the draft came after that.
    const { ctimeNs, mtimeNs } = await stat(staging, { bigint: true });
    expect(ctimeNs).toBe(mtimeNs);

    await saving;
    expect(await readFile(path, "utf8")).toBe("new");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it("keeps an existing figure's own and inherited access", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    execFileSync("/bin/chmod", ["+a", "staff deny execute", path]);
    const before = accessOf(path);
    await writeFigure(path, "new");
    expect(accessOf(path)).toBe(before);
    expect(before).toContain("everyone inherited allow read");
  });

  it("gives a new figure the access its folder passes on", async () => {
    await writeFile(join(folder, "direct"), "new");
    await writeFigure(join(folder, "title.figure"), "new");
    const access = accessOf(join(folder, "title.figure"));
    expect(access).toBe(accessOf(join(folder, "direct")));
    expect(access).toContain("everyone inherited allow read");
  });
});

// Returns the mode and the access list, without the other details on the first line.
function accessOf(path: string): string {
  const [details = "", ...list] = execFileSync("/bin/ls", ["-lde", path], { encoding: "utf8" })
    .trim()
    .split("\n");
  return [details.split(" ")[0], ...list].join("\n");
}
