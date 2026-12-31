import { describe, expect, it } from "vitest";

import { restOfName } from "./code-completions";

const KNOWN = new Set(["Text", "duration=", "color="]);

describe("picking a suggestion", () => {
  it.each([
    ["the rest of its name", "Te", 'xt = "Hi"', "Text", "xt"],
    ["the rest of a misspelled name", "Te", 'tx("Hi")', "Text", "tx"],
    ["a misspelled setting", "du", "raton=1)", "duration=", "raton="],
    ["a setting with a space after it", "du", "ration = 1)", "duration=", "ration ="],
    ["no value that follows", "", "1)", "duration=", ""],
    ["no name that follows", "col", "RED)", "color=", ""],
  ])("replaces %s", (_, typed, after, written, replaced) => {
    expect(restOfName(typed, after, written, KNOWN)).toBe(replaced);
  });
});
