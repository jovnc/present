import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, expect, it } from "vitest";

import { readSettings, writeSettings } from "./settings.service";

const DEFAULTS = { showCode: null, showTimeline: true };

let folder = "";
let path = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "settings-"));
  path = join(folder, "settings.json");
});
afterEach(() => rmSync(folder, { recursive: true }));

it("reads back what was written", () => {
  const settings = { showCode: true, showTimeline: false };
  writeSettings(path, settings);
  expect(readSettings(path)).toEqual(settings);
});

it.each(["", "{ not json", "null", "[]", '"dark"'])(
  "falls back on what it knows, or starts afresh, from %j",
  (text) => {
    writeFileSync(path, text);
    expect(readSettings(path)).toEqual(DEFAULTS);
    const known = { ...readSettings(path), showTimeline: false };
    expect(readSettings(path, known)).toEqual(known);
  },
);

it("replaces only the settings that aren't valid", () => {
  writeFileSync(path, JSON.stringify({ showCode: true, showTimeline: "no" }));
  expect(readSettings(path)).toEqual({ ...DEFAULTS, showCode: true });
});
