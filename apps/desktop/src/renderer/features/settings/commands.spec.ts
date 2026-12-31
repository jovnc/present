import { expect, it } from "vitest";

import { COMMANDS } from "./commands";

it("has no two commands on the same keys", () => {
  const keys = Object.values(COMMANDS);
  expect(new Set(keys).size).toBe(keys.length);
});
