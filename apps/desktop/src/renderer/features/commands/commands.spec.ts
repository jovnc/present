import { expect, it } from "vitest";

import { COMMAND_NAMES, commandWith, isReserved, keysFor, withKeys } from "./commands";

it("starts with no two commands on the same keys, and none on reserved ones", () => {
  const keys = COMMAND_NAMES.flatMap((name) => keysFor(name, {}) ?? []);
  expect(new Set(keys).size).toBe(keys.length);
  expect(keys.filter(isReserved)).toEqual([]);
});

it("takes keys from the command that had them", () => {
  const shortcuts = withKeys({}, "addText", "R");
  expect(commandWith("R", shortcuts)).toBe("addText");
  expect(keysFor("addBox", shortcuts)).toBeNull();
  expect(commandWith("T", shortcuts)).toBeUndefined();
});

it("counts a command back on its first keys as unchanged", () => {
  const changed = withKeys({}, "addText", "R");
  const back = withKeys(withKeys(changed, "addText", "T"), "addBox", "R");
  expect(JSON.stringify(back)).toBe("{}");
});
