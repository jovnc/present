import { dirname } from "node:path";

import { findCycles, type Import, packageOf, readImports } from "./imports";
import { type History, readHistory, readSources, type Source } from "./repository";

export function report(root: string, days: number, top: number) {
  const sources = readSources(root);
  const paths = sources.map(({ path }) => path);
  return renderReport(sources, readImports(root, paths), readHistory(root, days), days, top);
}

export function renderReport(
  sources: Source[],
  imports: Import[],
  history: History,
  days: number,
  top: number,
) {
  const { commits } = history;
  const files = sources.map(({ path, lines }) => ({
    path,
    lines,
    commits: commits.filter((paths) => paths.includes(path)).length,
    importedBy: imports.filter(({ to }) => to === path).length,
  }));
  const folders = [...Map.groupBy(files, ({ path }) => dirname(path))].map(([path, members]) => ({
    path,
    files: members.length,
    lines: members.reduce((total, { lines }) => total + lines, 0),
    commits: commits.filter((paths) => paths.some((file) => dirname(file) === path)).length,
  }));
  const packages = Map.groupBy(
    imports.filter(({ from, to }) => packageOf(from) !== packageOf(to)),
    ({ from, to }) => `${packageOf(from)} → ${packageOf(to)}`,
  );
  const runtime = imports.filter(({ isTypeOnly }) => !isTypeOnly);
  const lines = files.reduce((total, file) => total + file.lines, 0);
  const touching = (min: number, max: number) =>
    commits.filter(({ length }) => length >= min && length <= max).length;

  return [
    "# Architecture health",
    `At ${history.head}, ${history.date}: ${files.length} production files, ${lines} lines, and ${commits.length} commits that changed them in the last ${days} days.`,
    ...(history.isCutShort
      ? ["This clone is shallow, so older commits are missing. `git fetch --unshallow` gets them."]
      : []),
    "## Size",
    table(
      ["Folder", "Files", "Lines", "Commits"],
      highest(folders, top, (folder) => folder.lines).map((folder) => [
        folder.path,
        folder.files,
        folder.lines,
        folder.commits,
      ]),
    ),
    "## Hotspots: commits × lines",
    table(
      ["File", "Lines", "Commits", "Imported by"],
      highest(files, top, (file) => file.commits * file.lines).map((file) => [
        file.path,
        file.lines,
        file.commits,
        file.importedBy,
      ]),
    ),
    "## Dependencies",
    table(
      ["Packages", "Runtime", "Type-only"],
      [...packages].map(([name, links]) => {
        const typeOnly = links.filter(({ isTypeOnly }) => isTypeOnly).length;
        return [name, links.length - typeOnly, typeOnly];
      }),
    ),
    table(
      ["Most imported file", "Lines", "Commits", "Imported by"],
      highest(files, top, (file) => file.importedBy).map((file) => [
        file.path,
        file.lines,
        file.commits,
        file.importedBy,
      ]),
    ),
    cycleList("Runtime import cycles", findCycles(runtime)),
    cycleList("Import cycles when type-only imports count too", findCycles(imports)),
    "## Changes across files",
    table(
      ["Production files in a commit", "Commits"],
      [
        ["1", touching(1, 1)],
        ["2 to 5", touching(2, 5)],
        ["6 to 15", touching(6, 15)],
        ["16 or more", touching(16, Infinity)],
      ],
    ),
    "Files that change together though neither imports the other:",
    table(
      ["File", "Changes with", "Commits together"],
      highest(unlinkedPairs(files, imports, commits), top, (pair) => pair.strength).map(
        ({ first, second, together }) => [first, second, together],
      ),
    ),
  ].join("\n\n");
}

function unlinkedPairs(files: Source[], imports: Import[], commits: string[][]) {
  const current = new Set(files.map(({ path }) => path));
  const linked = new Set(imports.map(({ from, to }) => [from, to].toSorted().join("\n")));
  const pairs = new Map<
    string,
    { first: string; second: string; together: number; strength: number }
  >();
  for (const commit of commits) {
    const paths = commit.filter((path) => current.has(path)).toSorted();
    for (const [index, first] of paths.entries()) {
      for (const second of paths.slice(index + 1)) {
        const key = `${first}\n${second}`;
        if (linked.has(key)) continue;
        const pair = pairs.get(key) ?? { first, second, together: 0, strength: 0 };
        pair.together += 1;
        pair.strength += 1 / (commit.length - 1);
        pairs.set(key, pair);
      }
    }
  }
  return [...pairs.values()].filter(({ together }) => together > 1);
}

function highest<T>(items: T[], top: number, score: (item: T) => number) {
  return items
    .filter((item) => score(item) > 0)
    .toSorted((a, b) => score(b) - score(a))
    .slice(0, top);
}

function cycleList(title: string, cycles: string[][]) {
  if (cycles.length === 0) return `${title}: none.`;
  return `${title}:\n\n${cycles.map((group) => `- ${group.join(", ")}`).join("\n")}`;
}

function table(headings: string[], rows: (string | number)[][]) {
  if (rows.length === 0) return `${headings[0]}: nothing to show.`;
  const widths = headings.map((heading, column) =>
    Math.max(heading.length, ...rows.map((row) => String(row[column]).length)),
  );
  return [headings, widths.map((width) => "-".repeat(width)), ...rows]
    .map((row) => `| ${row.map((cell, i) => String(cell).padEnd(widths[i] ?? 0)).join(" | ")} |`)
    .join("\n");
}
