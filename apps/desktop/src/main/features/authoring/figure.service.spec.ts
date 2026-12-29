import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { readFigure } from "./figure.service";

let folder = "";
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "figure-"));
});
afterEach(() => rm(folder, { recursive: true }));

describe("readFigure", () => {
  it("reads Windows and old Mac line endings as plain new lines", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "é → 図\r\ntwo\rthree\n");
    expect(await readFigure(path)).toEqual({ ok: true, text: "é → 図\ntwo\nthree\n" });
  });

  it("tells a missing file from one that isn't text", async () => {
    const path = join(folder, "title.figure");
    expect(await readFigure(path)).toEqual({ ok: false, missing: true });
    await writeFile(path, Buffer.from([0xff, 0xfe, 0x00]));
    expect(await readFigure(path)).toEqual({ ok: false, missing: false });
  });
});
