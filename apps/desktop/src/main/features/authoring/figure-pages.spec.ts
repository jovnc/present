import { expect, it } from "vitest";

import { folderOf } from "./figure-pages";

it.each([
  ["a saved figure, its own folder", "/talk/a.figure", ["first.html"], "/talk"],
  ["an unsaved figure with a file, that file's folder", null, ["first.html"], "/pages"],
  ["an unsaved figure with only a site, none", null, ["https://example.com"], null],
  ["an unsaved figure whose file was deleted, none", null, [], null],
])("names files from: %s", (_, path, pages, folder) =>
  expect(folderOf({ path, pages, pageFolder: "/pages" })).toBe(folder),
);
