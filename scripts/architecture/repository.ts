import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Source = { path: string; lines: number };
export type History = { head: string; date: string; commits: string[][]; isCutShort: boolean };

const DAY = 24 * 60 * 60 * 1000;

function git(root: string, ...args: string[]) {
  const options = { cwd: root, encoding: "utf8", maxBuffer: 2 ** 30 } as const;
  const settings = ["-c", "core.quotePath=off", "-c", "log.showSignature=false"];
  return execFileSync("git", [...settings, ...args], options).trim();
}

export function isProduction(path: string) {
  return (
    /^(apps|packages)\/[^/]+\/src\/.+\.tsx?$/.test(path) &&
    !/\.(spec|test|d)\.tsx?$|\/fixtures\//.test(path)
  );
}

export function readSources(root: string): Source[] {
  return git(root, "ls-files")
    .split("\n")
    .filter((path) => isProduction(path) && existsSync(join(root, path)))
    .map((path) => {
      const lines = readFileSync(join(root, path), "utf8").split("\n");
      return { path, lines: lines.filter((line) => line.trim() !== "").length };
    });
}

export function readHistory(root: string, days: number): History {
  const [head = "", date = ""] = git(root, "show", "--no-patch", "--format=%h %cI").split(" ");
  const since = new Date(Date.parse(date) - days * DAY).toISOString();
  const log = git(
    root,
    "log",
    "--topo-order",
    "--no-merges",
    "--name-status",
    "--find-renames",
    `--since=${since}`,
    "--format=%x01%P",
  );
  const isShallow = git(root, "rev-parse", "--is-shallow-repository") === "true";
  const latestPaths = new Map<string, string>();
  const commits: string[][] = [];
  let isCutShort = false;
  for (const entry of log.split("\u0001").slice(1)) {
    const [parent, ...rows] = entry.split("\n");
    // A shallow clone's oldest commit has lost its parent, so git shows it adding every file.
    if (isShallow && !parent) {
      isCutShort = true;
      continue;
    }
    const files = new Set<string>();
    for (const row of rows.filter(Boolean)) {
      const [status, oldPath = "", newPath = oldPath] = row.split("\t");
      const path = latestPaths.get(newPath) ?? newPath;
      if (newPath !== oldPath) latestPaths.set(oldPath, path);
      if (status !== "R100" && isProduction(path)) files.add(path);
    }
    if (files.size > 0) commits.push([...files]);
  }
  return { head, date: date.slice(0, 10), commits, isCutShort };
}
