import { describe, expect, it } from "vitest";

import { keyframes } from "./keyframes";

describe("keyframes", () => {
  it("shows the blank canvas until a step sets a page, which later steps keep", () => {
    const steps = [{ page: null }, { page: "a.html" }, { page: null }, { page: "b.html" }];
    expect(keyframes(steps)).toEqual([
      { page: null },
      { page: "a.html" },
      { page: "a.html" },
      { page: "b.html" },
    ]);
  });
});
