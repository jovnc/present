import { describe, expect, it } from "vitest";

import type { Import } from "./imports";
import { renderReport } from "./report";

function render({
  lines = {},
  imports = [],
  commits = [],
  isCutShort = false,
  top = 10,
}: {
  lines?: Record<string, number>;
  imports?: Import[];
  commits?: string[][];
  isCutShort?: boolean;
  top?: number;
}) {
  const sources = Object.entries(lines).map(([path, count]) => ({ path, lines: count }));
  const history = { head: "abc1234", date: "2026-01-01", commits, isCutShort };
  return renderReport(sources, imports, history, 90, top);
}

function rows(report: string, heading: string) {
  const table = report.split("\n\n").find((block) => block.startsWith(`| ${heading}`)) ?? "";
  const cells = table.split("\n").map((row) => row.split("|").map((cell) => cell.trim()));
  return cells.slice(2).map((row) => row.slice(1, -1));
}

describe("renderReport", () => {
  it("ranks hotspots by commits × lines, and stops at the limit", () => {
    const report = render({
      lines: { long: 900, busy: 10, both: 100, mid: 50 },
      commits: [["busy", "both", "mid"], ["busy", "both"], ["busy"]],
      top: 2,
    });
    expect(rows(report, "File | Lines")).toEqual([
      ["both", "100", "2", "0"],
      ["mid", "50", "1", "0"],
    ]);
  });

  it("counts runtime and type-only imports between packages", () => {
    const report = render({
      imports: [
        { from: "apps/a/src/1", to: "packages/b/src/1", isTypeOnly: false },
        { from: "apps/a/src/2", to: "packages/b/src/1", isTypeOnly: true },
        { from: "apps/a/src/3", to: "packages/b/src/1", isTypeOnly: true },
        { from: "apps/a/src/1", to: "apps/a/src/2", isTypeOnly: false },
      ],
    });
    expect(rows(report, "Packages")).toEqual([["apps/a → packages/b", "1", "2"]]);
  });

  it("keeps cycles that only types close apart from runtime ones", () => {
    const report = render({
      imports: [
        { from: "a", to: "b", isTypeOnly: false },
        { from: "b", to: "a", isTypeOnly: true },
      ],
    });
    expect(report).toContain("Runtime import cycles: none.");
    expect(report).toContain("- a, b");
  });

  it("groups commits by how many files they touch", () => {
    const commits = [1, 2, 5, 6, 15, 16].map((length) => Array.from({ length }, (_, i) => `${i}`));
    expect(rows(render({ commits }), "Production files")).toEqual([
      ["1", "1"],
      ["2 to 5", "2"],
      ["6 to 15", "2"],
      ["16 or more", "1"],
    ]);
  });

  it("lists unlinked files that change together more than once, small commits first", () => {
    const report = render({
      lines: { a: 1, b: 1, c: 1, d: 1, e: 1 },
      imports: [{ from: "b", to: "a", isTypeOnly: true }],
      commits: [
        ["a", "b"],
        ["a", "b"],
        ["c", "d", "e"],
        ["c", "d", "e"],
        ["a", "e"],
        ["a", "e"],
        ["b", "c"],
      ],
      top: 2,
    });
    expect(rows(report, "File | Changes with")).toEqual([
      ["a", "e", "2"],
      ["c", "d", "2"],
    ]);
  });

  it("says when a shallow clone hides history", () => {
    expect(render({ isCutShort: true })).toContain("git fetch --unshallow");
    expect(render({})).not.toContain("git fetch --unshallow");
  });
});
