import {
  chmod,
  chown,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { writeFigure } from "./figure.service";

const otherGroup = process.getgroups?.().find((group) => group !== process.getegid?.());

describe.skipIf(process.platform === "win32")("writeFigure with limited permissions", () => {
  let folder = "";
  let path = "";
  beforeEach(async () => {
    folder = await mkdtemp(join(tmpdir(), "figure-"));
    await mkdir(join(folder, "figures"));
    path = join(folder, "figures/title.figure");
  });
  afterEach(async () => {
    vi.unstubAllEnvs();
    await chmod(join(folder, "figures"), 0o700);
    await rm(folder, { recursive: true });
  });

  it.each([
    { figure: "an existing figure", original: "original" },
    { figure: "a new figure", original: null },
  ])("saves $figure in a folder it can't list", async ({ original }) => {
    if (original !== null) await writeFile(path, original);
    await chmod(join(folder, "figures"), 0o300);
    await writeFigure(path, "new");
    expect(await readFile(path, "utf8")).toBe("new");
    await chmod(join(folder, "figures"), 0o700);
    expect(await readdir(join(folder, "figures"))).toEqual(["title.figure"]);
  });

  // Only root can give a file to another user, so this loses the group, which is checked with it.
  it.runIf(otherGroup)("refuses a save that would change who the file belongs to", async () => {
    await writeFile(path, "original");
    await chown(path, -1, otherGroup!);
    const script = `#!/bin/sh\n/bin/cp "$@" && chgrp ${process.getegid?.()} /dev/fd/4`;
    await writeFile(join(folder, "cp"), script, { mode: 0o755 });
    vi.stubEnv("PATH", `${folder}:${process.env.PATH}`);

    await expect(writeFigure(path, "new")).rejects.toThrow("belongs to");
    expect(await readFile(path, "utf8")).toBe("original");
    expect((await stat(path)).gid).toBe(otherGroup);
    expect(await readdir(join(folder, "figures"))).toEqual(["title.figure"]);
  });
});
