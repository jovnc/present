import { describe, expect, it } from "vitest";

import * as engine from "../../packages/figure/src/index";
import { generated, OPERATIONS, type Trial } from "./cases";
import { compare, reduce, type Engine } from "./compare";

describe("figure regression", () => {
  it("replays a case by seed and index without running earlier cases", () => {
    const first = generated(42, 17);
    expect(generated(43, 17)).not.toEqual(first);
    expect(generated(42, 18)).not.toEqual(first);
    expect(generated(42, 17)).toEqual(first);
  });

  it.each(OPERATIONS)("matches identical revisions for %s", (operation) => {
    expect(compare(engine, engine, { ...generated(1, 0), operation })).toBeNull();
  });

  it("reports a newly refused edit", () => {
    const trial: Trial = { source: 'Box("A")', operation: "delete", pick: 0, amount: 1 };
    expect(compare(engine, { ...engine, removeObjects: () => null }, trial)).toEqual({
      path: "figure.status",
      before: "edited",
      after: "refused",
    });
  });

  it("keeps the unrelated caption that changed when reducing a chart edit", () => {
    const trial: Trial = {
      source:
        'days = ["Mon", "Tue", "Wed"]\nPlot([5, 3, 9], labels=days)\nText(days[-1])\nCircle()',
      operation: "drop-row",
      pick: 0,
      amount: 1,
    };
    const faulty: Engine = {
      ...engine,
      changeRows(figure, chart, moment, rows) {
        const changed = engine.changeValues(
          figure,
          chart,
          moment,
          rows.map((row) => row.value),
        );
        if (!changed) return null;
        const shortened = engine.runFigure(
          changed.figure.program.source.replace(', "Wed"', ""),
          figure.measure,
        );
        return shortened.ok ? { ...changed, figure: shortened.figure } : null;
      },
    };
    const expected = { path: "figure.frames.0.0.1.look.text", before: "Wed", after: "Tue" };
    expect(compare(engine, faulty, trial)).toEqual(expected);
    const reduced = reduce(engine, faulty, trial, expected);
    expect(reduced.source).toContain("Text(days[-1])");
    expect(reduced.source).not.toContain("Circle()");
    expect(compare(engine, faulty, reduced)).toEqual(expected);
  });
});
