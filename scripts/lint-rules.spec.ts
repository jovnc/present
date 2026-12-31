import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeEach, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const editor = "apps/desktop/src/renderer/features/authoring";

let project: string;

beforeEach(() => {
  project = mkdtempSync(join(tmpdir(), "lint-rules-"));
  copyFileSync(join(root, ".oxlintrc.json"), join(project, ".oxlintrc.json"));
});

afterEach(() => rmSync(project, { recursive: true }));

function rejected(file: string, imports: string[]) {
  mkdirSync(dirname(join(project, file)), { recursive: true });
  writeFileSync(
    join(project, file),
    imports.map((path, index) => `export { a${index} } from "${path}";\n`).join(""),
  );
  const oxlint = join(root, "node_modules/oxlint/bin/oxlint");
  const { stdout } = spawnSync(process.execPath, [oxlint, "--format=unix", file], {
    cwd: project,
    encoding: "utf8",
  });
  const lines = [...stdout.matchAll(/:(\d+):\d+: .*\(no-restricted-imports\)/g)].map(([, line]) =>
    Number(line),
  );
  return imports.filter((_, index) => lines.includes(index + 1));
}

const elsewhere = ["./own", "react", "@/lib/utils", "@/features/settings/use-settings"];
const shared = "@shared/features/authoring/ipc";
const backend = ["electron", "node:fs", "@/../main/menu", "../../../../preload/preload"];
const outsideFolders = [
  "..",
  "../use-figure",
  "../canvas/overlay",
  "../brand-new/panel",
  "../../authoring/canvas/overlay",
  "../drawing/../canvas/overlay",
  "./../canvas/overlay",
  "@/features/authoring",
  "@/features/authoring/use-figure",
  "@/features/authoring/canvas/overlay",
  "@/features/authoring/brand-new/panel",
  "@/features/settings/../authoring/canvas/overlay",
];
const model = ["../model/selection", "@/features/authoring/model/selection"];
const drawing = ["../drawing/colors", "@/features/authoring/drawing/colors"];

it.each([
  { file: "canvas/a.tsx", allowed: [...model, ...drawing], refused: [] },
  { file: "timeline/a.ts", allowed: [...model, ...drawing], refused: [] },
  { file: "another-panel/a.tsx", allowed: [...model, ...drawing], refused: [] },
  { file: "another-panel/nested/a.ts", allowed: drawing, refused: ["../../canvas/overlay"] },
  { file: "model/a.ts", allowed: drawing, refused: model },
  { file: "drawing/a.ts", allowed: [], refused: [...model, ...drawing] },
])("keeps imports in the editor's $file one way", ({ file, allowed, refused }) => {
  const bad = [...backend, ...outsideFolders, ...refused];
  expect(rejected(`${editor}/${file}`, [...elsewhere, shared, ...allowed, ...bad])).toEqual(bad);
});

it("lets the editor's own files import every folder but not the backend", () => {
  const folders = ["./canvas/overlay", "./another-panel/a", "./model/selection"];
  expect(
    rejected(`${editor}/authoring-screen.tsx`, [...elsewhere, shared, ...folders, ...backend]),
  ).toEqual(backend);
});
