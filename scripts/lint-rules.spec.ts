import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, posix } from "node:path";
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

function pathsTo(target: string, file: string) {
  return [posix.relative(posix.dirname(file), target), `@/features/authoring/${target}`];
}

function backend(file: string) {
  const preload = posix.relative(posix.dirname(`${editor}/${file}`), "apps/desktop/src/preload");
  return ["electron", "node:fs", "@/../main/menu", `${preload}/preload`];
}

function outsideFolders(file: string) {
  const up = posix.relative(posix.dirname(file), "");
  return [
    up,
    "@/features/authoring",
    ...["use-figure", "timeline/ruler", "brand-new/panel"].flatMap((path) => pathsTo(path, file)),
    `${up}/../authoring/timeline/ruler`,
    `${up}/drawing/../timeline/ruler`,
    `./${up}/timeline/ruler`,
    "@/features/authoring/drawing/../timeline/ruler",
    "@/features/settings/../authoring/timeline/ruler",
  ];
}

const layers = ["model/selection", "drawing/colors"];

it.each([
  { file: "canvas/a.tsx", allowed: layers, refused: [] },
  { file: "another-panel/a.tsx", allowed: layers, refused: [] },
  { file: "another-panel/nested/a.ts", allowed: layers, refused: [] },
  { file: "another-panel/nested/deeper/a.ts", allowed: layers, refused: [] },
  { file: "model/a.ts", allowed: ["drawing/colors"], refused: ["canvas/overlay"] },
  { file: "model/nested/a.ts", allowed: ["drawing/colors"], refused: ["canvas/overlay"] },
  { file: "drawing/a.ts", allowed: [], refused: ["model/selection"] },
  { file: "drawing/nested/a.ts", allowed: [], refused: ["model/selection"] },
])("keeps imports in the editor's $file one way", ({ file, allowed, refused }) => {
  const good = [...elsewhere, shared, ...allowed.flatMap((path) => pathsTo(path, file))];
  const bad = [
    ...backend(file),
    ...outsideFolders(file),
    ...refused.flatMap((path) => pathsTo(path, file)),
  ];
  expect(rejected(`${editor}/${file}`, [...good, ...bad])).toEqual(bad);
});

it("lets the editor's own files import every folder but not the backend", () => {
  const file = "authoring-screen.tsx";
  const good = [...elsewhere, shared, "./canvas/overlay", "./another-panel/a", "./model/selection"];
  expect(rejected(`${editor}/${file}`, [...good, ...backend(file)])).toEqual(backend(file));
});
