import { mkdtemp, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readFigure, watchFigure, writeFigure } from "./figure.service";

let folder = "";
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "figure-"));
});
afterEach(() => rm(folder, { recursive: true }));

describe("readFigure", () => {
  it("reads back what was written, making the folder if needed", async () => {
    const path = join(folder, "new/title.figure");
    await writeFigure(path, "é → 図\n", { path: null, images: new Map(), savedImages: new Set() });
    expect(await readFigure(path)).toEqual({ ok: true, text: "é → 図\n" });
  });

  it("reads Windows and old Mac line endings as plain new lines", async () => {
    const path = join(folder, "title.figure");
    await writeFigure(path, "one\r\ntwo\rthree\n", {
      path: null,
      images: new Map(),
      savedImages: new Set(),
    });
    expect(await readFigure(path)).toEqual({ ok: true, text: "one\ntwo\nthree\n" });
  });

  it("tells a missing file from one that isn't text", async () => {
    const path = join(folder, "title.figure");
    expect(await readFigure(path)).toEqual({ ok: false, missing: true });
    await writeFile(path, Buffer.from([0xff, 0xfe, 0x00]));
    expect(await readFigure(path)).toEqual({ ok: false, missing: false });
  });
});

describe("watchFigure", () => {
  it("keeps noticing changes after the file is replaced", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "one");
    const onChange = vi.fn<() => void>();
    const stop = watchFigure(path, onChange);

    await writeFile(join(folder, "draft"), "two");
    await rename(join(folder, "draft"), path);
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(1), 3000);

    await writeFile(path, "three!");
    await vi.waitFor(() => expect(onChange).toHaveBeenCalledTimes(2), 3000);
    stop();
  });
});
