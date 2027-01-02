import { expect, it } from "vitest";

import { picturesIn } from "./clipboard";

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
