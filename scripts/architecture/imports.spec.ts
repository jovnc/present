import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { findCycles, type Import, readImports } from "./imports";

const FORMS = [
  { name: "value", code: `import { b } from "./b";`, isTypeOnly: false },
  { name: "side-effect", code: `import "./b";`, isTypeOnly: false },
  { name: "inline-type", code: `import { type B } from "./b";`, isTypeOnly: false },
  { name: "export", code: `export * from "./b";`, isTypeOnly: false },
  { name: "lazy", code: `export const load = () => import("./b");`, isTypeOnly: false },
  {
    name: "both",
    code: `import type { B } from "./b"; import { b } from "./b";`,
    isTypeOnly: false,
  },
  { name: "type", code: `import type { B } from "./b";`, isTypeOnly: true },
  { name: "type-export", code: `export type { B } from "./b";`, isTypeOnly: true },
  { name: "import-type", code: `export type C = import("./b").B;`, isTypeOnly: true },
  { name: "alias", code: `import type { B } from "@/b";`, isTypeOnly: true },
];

describe("readImports", () => {
  let root = "";
  let imports: Import[] = [];

  beforeAll(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), "architecture-")));
    mkdirSync(join(root, "packages/a/src"), { recursive: true });
    const write = (path: string, text: string) =>
      writeFileSync(join(root, "packages/a", path), text);
    const paths = { "@/*": ["./src/*"] };
    const compilerOptions = { module: "preserve", moduleResolution: "bundler", paths };
    write("tsconfig.json", JSON.stringify({ compilerOptions, include: ["src"] }));
    write("src/b.ts", "export type B = number; export const b = 1;");
    for (const { name, code } of FORMS) write(`src/${name}.ts`, code);
    const sources = ["b", ...FORMS.map(({ name }) => name)];
    imports = readImports(
      root,
      sources.map((name) => `packages/a/src/${name}.ts`),
    );
  });

  afterAll(() => rmSync(root, { recursive: true }));

  it.each(FORMS)("reads $code with isTypeOnly $isTypeOnly", ({ name, isTypeOnly }) => {
    const from = `packages/a/src/${name}.ts`;
    expect(imports.filter((link) => link.from === from)).toEqual([
      { from, to: "packages/a/src/b.ts", isTypeOnly },
    ]);
  });
});

describe("findCycles", () => {
  it.each([
    { name: "a chain", links: ["ab", "bc", "ac"], cycles: [] },
    {
      name: "a loop with files leading in and out",
      links: ["xa", "ab", "ba", "by"],
      cycles: ["ab"],
    },
    { name: "loops that share a file", links: ["ab", "bc", "ca", "ad", "da"], cycles: ["abcd"] },
    {
      name: "one loop leading to another",
      links: ["ab", "ba", "bc", "cd", "dc"],
      cycles: ["ab", "cd"],
    },
  ])("groups the files of $name", ({ links, cycles }) => {
    const found = findCycles(links.map((link) => ({ from: link.charAt(0), to: link.charAt(1) })));
    expect(found.map((group) => group.join(""))).toEqual(cycles);
  });
});
