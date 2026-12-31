import { execFileSync } from "node:child_process";
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rename,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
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
    await writeFigure(path, "é → 図\n");
    expect(await readFigure(path)).toEqual({ ok: true, text: "é → 図\n" });
  });

  it("reads Windows and old Mac line endings as plain new lines", async () => {
    const path = join(folder, "title.figure");
    await writeFigure(path, "one\r\ntwo\rthree\n");
    expect(await readFigure(path)).toEqual({ ok: true, text: "one\ntwo\nthree\n" });
  });

  it("tells a missing file from one that isn't text", async () => {
    const path = join(folder, "title.figure");
    expect(await readFigure(path)).toEqual({ ok: false, missing: true });
    await writeFile(path, Buffer.from([0xff, 0xfe, 0x00]));
    expect(await readFigure(path)).toEqual({ ok: false, missing: false });
  });
});

describe("writeFigure", () => {
  it("replaces the file, keeping its permissions and leaving nothing beside it", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "a longer original");
    await chmod(path, 0o660);
    await writeFigure(path, "new");
    expect(await readFile(path, "utf8")).toBe("new");
    expect((await stat(path)).mode & 0o777).toBe(0o660);
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it("refuses to replace a read-only file", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    await chmod(path, 0o444);
    await expect(writeFigure(path, "new")).rejects.toThrow("EACCES");
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it.each([
    { target: "an existing file", original: "original" },
    { target: "a file not made yet", original: null },
  ])("writes through a link to $target", async ({ original }) => {
    await mkdir(join(folder, "shared"));
    const target = join(folder, "shared/title.figure");
    if (original !== null) await writeFile(target, original);
    const link = join(folder, "link.figure");
    await symlink("shared/title.figure", link);

    await writeFigure(link, "new");
    expect((await lstat(link)).isSymbolicLink()).toBe(true);
    expect(await readFile(target, "utf8")).toBe("new");
  });

  it("never touches the original's contents, so stopping partway can't damage them", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    const original = await open(path);
    await writeFigure(path, "new");
    expect(await original.readFile("utf8")).toBe("original");
    await original.close();
  });

  it.each([
    { room: "the new text", original: "original" },
    { room: "even the original", original: "original ".repeat(1000) },
  ])("keeps the original and cleans up without room for $room", async ({ original }) => {
    const path = join(folder, "title.figure");
    await writeFile(path, original);
    expect(saveWithoutRoom(path)).toBe("refused");
    expect(await readFile(path, "utf8")).toBe(original);
    expect(await readdir(folder)).toEqual(["title.figure"]);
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

// Saves from a process with a tiny file size limit, so real writes fail partway.
function saveWithoutRoom(path: string): string {
  const save = `
    const [service, path] = process.argv.slice(1);
    const { writeFigure } = await import(service);
    await writeFigure(path, "new ".repeat(5000)).catch(() => process.stdout.write("refused"));
  `;
  const service = new URL("./figure.service.ts", import.meta.url).href;
  const node = [process.execPath, "--input-type=module", "--eval", save, service, path];
  return execFileSync("/bin/sh", ["-c", 'ulimit -c 0; ulimit -f 2; exec "$@"', "sh", ...node], {
    encoding: "utf8",
    timeout: 20_000,
  });
}
