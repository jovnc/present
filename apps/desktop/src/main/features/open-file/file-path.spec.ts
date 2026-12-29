import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

import { filePathFromArgs } from "./file-path";

describe("filePathFromArgs", () => {
  it("finds a presentation or a figure among the other arguments", () => {
    expect(filePathFromArgs(["electron", ".", "talk.YML"])).toBe(resolve("talk.YML"));
    expect(filePathFromArgs(["present", "--flag", "a/b.figure"])).toBe(resolve("a/b.figure"));
  });

  it("finds nothing when no argument is a file it opens", () => {
    expect(filePathFromArgs(["app.figure", ".", "notes.txt"])).toBe(null);
  });
});
