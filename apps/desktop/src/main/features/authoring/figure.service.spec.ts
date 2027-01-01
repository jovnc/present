import { execFileSync } from "node:child_process";
import { chmodSync, readdirSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import {
  chmod,
  link,
  lstat,
  mkdir,
  mkdtemp,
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
import { setImmediate } from "node:timers/promises";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readFigure, watchFigure, writeFigure } from "./figure.service";

// Saving over a file starts PowerShell on Windows, which can take seconds.
const SAVE_LIMIT = process.platform === "win32" ? 20_000 : 3000;
vi.setConfig({ testTimeout: SAVE_LIMIT + 2000 });

let folder = "";
beforeEach(async () => {
  folder = await mkdtemp(join(tmpdir(), "figure-"));
});
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(folder, { recursive: true });
});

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
  it("replaces the file, leaving nothing beside it", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "a longer original");
    await writeFigure(path, "new");
    expect(await readFile(path, "utf8")).toBe("new");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it("refuses to replace a read-only file", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    await chmod(path, 0o444);
    await expect(writeFigure(path, "new")).rejects.toThrow(/EACCES|EPERM/);
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(folder)).toEqual(["title.figure"]);
    await chmod(path, 0o644);
  });

  it("never touches the original's contents, so stopping partway can't damage them", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    await link(path, join(folder, "same file"));
    await writeFigure(path, "new");
    expect(await readFile(join(folder, "same file"), "utf8")).toBe("original");
  });

  it.each([
    { change: "changes the file", original: "original" },
    { change: "makes the file", original: null },
  ])("keeps the other version when another program $change during a save", async ({ original }) => {
    const path = join(folder, "title.figure");
    if (original !== null) await writeFile(path, original);
    const saving = saveWhile(path, () => writeFileSync(path, "theirs"));
    await expect(saving).rejects.toThrow("changed");
    expect(await readFile(path, "utf8")).toBe("theirs");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });
});

describe.skipIf(process.platform === "win32")("writeFigure on macOS and Linux", () => {
  it("keeps the file's permissions", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    await chmod(path, 0o660);
    await writeFigure(path, "new");
    expect((await stat(path)).mode & 0o777).toBe(0o660);
  });

  it("keeps the file's tags", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    setTags(path, "red");
    await writeFigure(path, "new");
    expect(tagsOf(path)).toBe("red");
  });

  it.each([
    { target: "an existing file", original: "original" },
    { target: "a file not made yet", original: null },
  ])("writes through a link to $target", async ({ original }) => {
    await mkdir(join(folder, "shared"));
    const target = join(folder, "shared/title.figure");
    if (original !== null) await writeFile(target, original);
    const shortcut = join(folder, "link.figure");
    await symlink("shared/title.figure", shortcut);

    await writeFigure(shortcut, "new");
    expect((await lstat(shortcut)).isSymbolicLink()).toBe(true);
    expect(await readFile(target, "utf8")).toBe("new");
  });

  it("refuses a link through a missing folder, whatever else it seems to name", async () => {
    const other = join(folder, "other.figure");
    await writeFile(other, "unrelated");
    const shortcut = join(folder, "link.figure");
    await symlink("missing/../other.figure", shortcut);

    await expect(writeFigure(shortcut, "new")).rejects.toThrow("ENOENT");
    expect(await readFile(other, "utf8")).toBe("unrelated");
    expect((await readdir(folder)).toSorted()).toEqual(["link.figure", "other.figure"]);
  });

  it("refuses when the link is pointed at another file during a save", async () => {
    const shortcut = join(folder, "link.figure");
    await writeFile(join(folder, "a.figure"), "a");
    await writeFile(join(folder, "b.figure"), "b");
    await symlink("a.figure", shortcut);

    const saving = saveWhile(shortcut, () => {
      unlinkSync(shortcut);
      symlinkSync("b.figure", shortcut);
    });
    await expect(saving).rejects.toThrow("changed");
    expect(await readFile(join(folder, "a.figure"), "utf8")).toBe("a");
    expect(await readFile(shortcut, "utf8")).toBe("b");
    expect((await readdir(folder)).toSorted()).toEqual(["a.figure", "b.figure", "link.figure"]);
  });

  it("keeps permissions that are tightened during a save", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    await chmod(path, 0o644);
    await expect(saveWhile(path, () => chmodSync(path, 0o600))).rejects.toThrow("changed");
    expect((await stat(path)).mode & 0o777).toBe(0o600);
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it.each([
    { failure: "stops partway", message: "error writing: Input/output error" },
    { failure: "can't keep tags", message: "unrecognized option: preserve=xattr" },
  ])("keeps the original and cleans up when copying it $failure", async ({ message }) => {
    const path = join(folder, "figures/title.figure");
    await writeFigure(path, "original");
    await replaceCopyCommand(brokenCopy(message));
    await expect(writeFigure(path, "new")).rejects.toThrow(message);
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(join(folder, "figures"))).toEqual(["title.figure"]);
  });

  it("never copies another file that takes the original's place during a save", async () => {
    const path = join(folder, "figures/title.figure");
    const other = join(folder, "other.figure");
    await writeFigure(path, "original");
    await writeFile(other, "other");
    await replaceCopyCommand(`
      cd "${folder}/figures" && rm title.figure && ln -s ../other.figure title.figure
      /bin/cp "$@" && find . -path "*.tmp*" -type f -exec cat {} + > ../copied`);
    await expect(writeFigure(path, "new")).rejects.toThrow("changed");
    expect(await readFile(join(folder, "copied"), "utf8")).toBe("original");
    expect(await readFile(other, "utf8")).toBe("other");
    expect(await readdir(join(folder, "figures"))).toEqual(["title.figure"]);
  });

  it("never writes into or removes another file that takes the draft's place during a save", async () => {
    const path = join(folder, "figures/title.figure");
    const other = join(folder, "other.figure");
    await writeFigure(path, "original");
    await writeFile(other, "other");
    await replaceCopyCommand(`
      /bin/cp "$@" && cd "${folder}/figures"
      for draft in $(find . -path "*.tmp*" -type f); do ln -sf "${other}" "$draft"; done`);
    await expect(writeFigure(path, "new")).rejects.toThrow("changed");
    expect(await readFile(other, "utf8")).toBe("other");
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(join(folder, "figures"))).toHaveLength(2);
  });

  // Elsewhere the draft sits in the folder itself, so a folder that can't change keeps it too.
  it.runIf(process.platform === "linux")(
    "removes the draft when it can't be put in place",
    async () => {
      const path = join(folder, "title.figure");
      await writeFile(path, "original");
      await expect(saveWhile(path, () => chmodSync(folder, 0o555))).rejects.toThrow("EACCES");
      await chmod(folder, 0o755);
      const left = await readdir(folder, { recursive: true, withFileTypes: true });
      expect(left.filter((entry) => entry.isFile()).map(({ name }) => name)).toEqual([
        "title.figure",
      ]);
      expect(await readFile(path, "utf8")).toBe("original");
    },
  );

  it.runIf(process.platform === "linux")("refuses a draft folder someone else owns", async () => {
    const path = join(folder, "title.figure");
    await writeFile(path, "original");
    vi.spyOn(process, "geteuid").mockReturnValueOnce(1 + (await stat(folder)).uid);
    await expect(writeFigure(path, "new")).rejects.toThrow("isn't private");
    expect(await readFile(path, "utf8")).toBe("original");
    expect(await readdir(folder)).toEqual(["title.figure"]);
  });

  it("leaves nothing behind when the folder is moved during a save", async () => {
    const path = join(folder, "figures/title.figure");
    await writeFigure(path, "original");
    await replaceCopyCommand(`
      /bin/cp "$@" && cd "${folder}" && mv figures moved && mkdir figures
      echo other > figures/title.figure`);
    await expect(writeFigure(path, "new")).rejects.toThrow("changed");
    expect(await readFile(join(folder, "moved/title.figure"), "utf8")).toBe("original");
    expect(await readdir(join(folder, "moved"))).toEqual(["title.figure"]);
    expect(await readFile(path, "utf8")).toBe("other\n");
    expect(await readdir(join(folder, "figures"))).toEqual(["title.figure"]);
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

// Fails partway once, then works.
const brokenCopy = (message: string) => `
  [ -e "$0.used" ] && exec /bin/cp "$@"
  touch "$0.used"
  for to; do :; done
  echo partial > "$to"
  echo "cp: ${message}" >&2
  exit 1`;

async function replaceCopyCommand(script: string) {
  const bin = join(folder, "bin");
  await mkdir(bin);
  await writeFile(join(bin, "cp"), `#!/bin/sh\n${script}`, { mode: 0o755 });
  vi.stubEnv("PATH", `${bin}:${process.env.PATH}`);
}

async function saveWhile(path: string, change: () => void) {
  const before = readdirSync(folder).length;
  const saving = writeFigure(path, "mine");
  const ended = new AbortController();
  const end = (cause: unknown) =>
    ended.abort(new Error("The save ended before its draft appeared", { cause }));
  void saving.then(end, end);
  const giveUp = AbortSignal.any([ended.signal, AbortSignal.timeout(SAVE_LIMIT)]);
  while (readdirSync(folder).length === before) {
    giveUp.throwIfAborted();
    await setImmediate();
  }
  change();
  await saving;
}

const TAGS = "user.xdg.tags";
const PYTHON_SET = "import os, sys; os.setxattr(sys.argv[1], sys.argv[2], sys.argv[3].encode())";
const PYTHON_GET = "import os, sys; print(os.getxattr(sys.argv[1], sys.argv[2]).decode())";

function setTags(path: string, tags: string) {
  if (process.platform === "darwin") execFileSync("xattr", ["-w", TAGS, tags, path]);
  else execFileSync("python3", ["-c", PYTHON_SET, path, TAGS, tags]);
}

function tagsOf(path: string): string {
  const tags =
    process.platform === "darwin"
      ? execFileSync("xattr", ["-p", TAGS, path])
      : execFileSync("python3", ["-c", PYTHON_GET, path, TAGS]);
  return tags.toString().trim();
}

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
