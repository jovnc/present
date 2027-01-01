import { describe, expect, it } from "vitest";

import { FIGURES, run } from "../../../fixtures";
import { faultsIn } from "../../../fixtures/drag-faults";

describe("dragging an object", { timeout: 20_000 }, () => {
  it.each(FIGURES)("lands where it is dropped when moved by itself in %s", (_, source) => {
    expect(faultsIn(run(source), true)).toEqual([]);
  });
});
