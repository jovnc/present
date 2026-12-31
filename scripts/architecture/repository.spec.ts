import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { isProduction, readHistory, readSources } from "./repository";

const SRC = "packages/a/src";

describe("isProduction", () => {
  it.each([
    ["apps/desktop/src/main/main.ts", true],
    ["packages/figure/src/view.tsx", true],
    ["packages/figure/src/view.spec.tsx", false],
    ["packages/figure/src/types.d.ts", false],
    ["packages/figure/src/fixtures/index.ts", false],
    ["apps/desktop/e2e/app.ts", false],
    ["apps/desktop/vite.config.ts", false],
    ["scripts/architecture/main.ts", false],
  ])("%s is %s", (path, expected) => {
    expect(isProduction(path)).toBe(expected);
  });
});

describe("a repository", () => {
  let folder = "";
  let root = "";

  function git(date: string, ...args: string[]) {
    const user = ["-c", "user.name=Test", "-c", "user.email=test@example.com"];
    const settings = [...user, "-c", "commit.gpgSign=false", "-c", "core.hooksPath=/dev/null"];
    const env = { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
    execFileSync("git", [...settings, ...args], { cwd: root, env, stdio: "pipe" });
  }

  function commit(date: string, files: Record<string, string> = {}) {
    for (const [name, text] of Object.entries(files)) writeFileSync(join(root, SRC, name), text);
    git(date, "add", "--all");
    git(date, "commit", "--quiet", "--message", "change");
  }

  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "architecture-"));
    root = join(folder, "origin");
    mkdirSync(join(root, SRC), { recursive: true });
    const text = "const a = 1;\n\nconst b = 2;\nconst c = 3;\n  \nexport { a, b, c };\n";
    git("2020-01-01T00:00:00Z", "init", "--quiet");
    commit("2020-01-01T00:00:00Z", { "old.ts": text, "other.ts": "export {};\n" });
    renameSync(join(root, SRC, "old.ts"), join(root, SRC, "moved.ts"));
    commit("2020-02-20T00:00:00Z");
    renameSync(join(root, SRC, "moved.ts"), join(root, SRC, "new.ts"));
    commit("2020-03-01T00:00:00Z", { "new.ts": `${text}export const d = 4;\n`, "a.spec.ts": "" });
  });

  afterAll(() => rmSync(folder, { recursive: true }));

  it("counts the lines that aren't blank in production files", () => {
    expect(readSources(root)).toEqual([
      { path: `${SRC}/new.ts`, lines: 5 },
      { path: `${SRC}/other.ts`, lines: 1 },
    ]);
  });

  it("follows a file through renames, without counting a plain move as a change", () => {
    expect(readHistory(root, 90)).toMatchObject({
      date: "2020-03-01",
      commits: [[`${SRC}/new.ts`], [`${SRC}/new.ts`, `${SRC}/other.ts`]],
      isCutShort: false,
    });
  });

  it("counts days back from the latest commit", () => {
    expect(readHistory(root, 30).commits).toEqual([[`${SRC}/new.ts`]]);
  });

  it.each([
    { depth: 2, days: 90, commits: [[`${SRC}/new.ts`]], isCutShort: true },
    { depth: 2, days: 5, commits: [[`${SRC}/new.ts`]], isCutShort: false },
    { depth: 1, days: 90, commits: [], isCutShort: true },
  ])("reads $days days of a clone $depth deep", ({ depth, days, commits, isCutShort }) => {
    const clone = join(folder, `clone-${depth}-${days}`);
    const source = pathToFileURL(root).href;
    execFileSync("git", ["clone", "--quiet", `--depth=${depth}`, source, clone]);
    expect(readHistory(clone, days)).toMatchObject({ commits, isCutShort });
  });
});
