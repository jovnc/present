import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

function runMain(...args: string[]) {
  const main = join(import.meta.dirname, "main.ts");
  return spawnSync(process.execPath, [main, ...args], { cwd: tmpdir(), encoding: "utf8" });
}

describe("main", () => {
  it("reports on this repository from any folder", () => {
    const { status, stdout, stderr } = runMain("--top", "1");
    expect({ status, stderr }).toEqual({ status: 0, stderr: "" });
    expect(stdout).toContain("apps/desktop → packages/figure");
  });

  it("explains its options when one isn't a whole number", () => {
    const { status, stderr } = runMain("--days", "soon");
    expect(status).toBe(1);
    expect(stderr).toContain("Usage:");
  });
});
