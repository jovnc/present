import { afterEach, expect, it, vi } from "vitest";

import { picturesIn, readClipboard } from "./clipboard";

afterEach(() => vi.unstubAllGlobals());

it.each([
  { copied: "a picture with its file name", text: "cat.png\n", kept: ["cat.png"] },
  { copied: "a picture of cells", text: "Q1\t5", kept: [] },
])("finds the pictures to paste from the menu in $copied", async ({ text, kept }) => {
  const contents = { "image/png": "", "text/plain": text };
  const item = {
    types: Object.keys(contents),
    getType: async (type: keyof typeof contents) => new Blob([contents[type]], { type }),
  };
  vi.stubGlobal("navigator", { clipboard: { read: async () => [item] } });
  expect(picturesIn(await readClipboard()).map(({ name }) => name)).toEqual(kept);
});

it.each([
  { copied: "a screenshot", names: ["image.png"], text: "", kept: ["image.png"] },
  { copied: "one file", names: ["cat.png"], text: "cat.png", kept: ["cat.png"] },
  {
    copied: "two files",
    names: ["cat.png", "dog.png"],
    text: "cat.png\r\ndog.png\n",
    kept: ["cat.png", "dog.png"],
  },
  { copied: "spreadsheet cells", names: ["image.png"], text: "Q1\t5\nQ2\t7", kept: [] },
  {
    copied: "a sentence that has the file's name",
    names: ["cat.png"],
    text: "See cat.png",
    kept: [],
  },
])("finds the pictures to paste in $copied", ({ names, text, kept }) => {
  const files = names.map((name) => new File([], name, { type: "image/png" }));
  expect(picturesIn({ files, text }).map(({ name }) => name)).toEqual(kept);
});

it("leaves out files that aren't pictures", () => {
  const files = [new File([], "notes.txt", { type: "text/plain" })];
  expect(picturesIn({ files, text: "" })).toEqual([]);
});
