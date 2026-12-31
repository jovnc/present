import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { Theme } from "@shared/features/settings/constants";
import { afterEach, beforeEach, expect, it } from "vitest";

import { readSettings, writeSettings } from "./settings.service";

const DEFAULTS = {
  theme: "system",
  snapping: true,
  animationLength: 0.6,
  codeSize: 12.5,
  showPanel: true,
  panelTab: "format",
  showTimeline: true,
  shortcuts: {},
};

let folder = "";
let path = "";
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), "settings-"));
  path = join(folder, "settings.json");
});
afterEach(() => rmSync(folder, { recursive: true }));

it("reads back what was written", () => {
  const settings = {
    ...readSettings(path),
    theme: Theme.Dark,
    shortcuts: { group: "Alt+G", bold: null },
  } as const;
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
  const damaged = {
    theme: "blue",
    snapping: false,
    animationLength: -1,
    codeSize: "large",
    showPanel: false,
    shortcuts: { group: "Alt+G", bold: null, delete: 4, duplicate: "" },
  };
  writeFileSync(path, JSON.stringify(damaged));
  expect(readSettings(path)).toEqual({
    ...DEFAULTS,
    snapping: false,
    showPanel: false,
    shortcuts: { group: "Alt+G", bold: null },
  });
});
