import { expect, it } from "vitest";

import { editsBetween } from "./diff";

const BEFORE = "a = Box(at=(20, 10))\n\nb = Box(at=(50, 10))\n";

it.each([
  ["a whole number", BEFORE.replace("50", "55"), [{ from: 34, to: 36, insert: "55" }]],
  ["a new line", `${BEFORE}c = 1\n`, [{ from: 43, to: 43, insert: "c = 1\n" }]],
  ["a line taken out", BEFORE.slice(22), [{ from: 0, to: 22, insert: "" }]],
  [
    "two changes, leaving what is between them",
    BEFORE.replace("20", "7").replace("50", "60"),
    [
      { from: 12, to: 14, insert: "7" },
      { from: 34, to: 36, insert: "60" },
    ],
  ],
  ["nothing", BEFORE, []],
])("changes only %s", (_, after, edits) => {
  expect(editsBetween(BEFORE, after)).toEqual(edits);
});
