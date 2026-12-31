import { describe, expect, it } from "vitest";

import * as engine from "../../packages/figure/src/index";
import { generated, OPERATIONS, type Trial } from "./cases";
import { checkEngine, compare, reduce, type Engine } from "./compare";

describe("figure regression", () => {
  it("replays a case by seed and index without running earlier cases", () => {
    const first = generated(42, 17);
    expect(generated(43, 17)).not.toEqual(first);
    expect(generated(42, 18)).not.toEqual(first);
    expect(generated(42, 17)).toEqual(first);
  });

  it.each(OPERATIONS)("matches identical revisions for %s", (operation) => {
    expect(compare(engine, engine, { ...generated(1, 0), operation })).toEqual([]);
  });

  it("reports a newly refused edit", () => {
    const trial: Trial = { source: 'Box("A")', operation: "delete", pick: 0, amount: 1 };
    expect(compare(engine, { ...engine, removeObjects: () => null }, trial)).toEqual([
      {
        path: "figure.status",
        before: "edited",
        after: "refused",
      },
    ]);
  });

  it.each(['Box("A").pulse(RED)\nwait(2)', 'Box("A").pulse(RED)\nBox("B").pulse(RED)'])(
    "detects a weaker pulse away from its peak in %s",
    (source) => {
      const faulty: Engine = {
        ...engine,
        frameAt(figure, now) {
          const frame = engine.frameAt(figure, now);
          for (const { pulse } of frame) {
            if (pulse && pulse.strength < 1) pulse.strength *= 0.9;
          }
          return frame;
        },
      };
      const result = compare(engine, faulty, { source, operation: "recolor", pick: 0, amount: 1 });
      expect(result).toHaveProperty("0.path", expect.stringMatching(/\.pulse\.strength$/));
    },
  );

  it.each([
    ['Box("A", solid=True)', "solid"],
    ['Text("B", bold=True)', "bold"],
    ["Line(at=(0, 0), to=(10, 10), dashed=True)", "dashed"],
  ])("reports style lost when pasting %s", (source, setting) => {
    const faulty: Engine = {
      ...engine,
      pasteObjects(figure, copied, step) {
        return engine.pasteObjects(figure, copied.replace("=True", "=False"), step);
      },
    };
    expect(
      compare(engine, faulty, { source, operation: "duplicate", pick: 0, amount: 1 }),
    ).toContainEqual({ path: `figure.shapes.1.${setting}`, before: true, after: false });
  });

  it("reports comment loss even when recoloring also changes geometry", () => {
    const faulty: Engine = {
      ...engine,
      frameAt(figure, now) {
        const frame = engine.frameAt(figure, now);
        for (const { box } of frame) box.y += 1;
        return frame;
      },
      changeSetting(...args) {
        const edited = engine.changeSetting(...args);
        if (!edited) return null;
        const { program, measure } = edited.figure;
        const result = engine.runFigure(program.source.replace("# keep", ""), measure);
        return result.ok ? { ...edited, figure: result.figure } : null;
      },
    };
    const trial: Trial = { source: 'Box("#A")  # keep', operation: "recolor", pick: 0, amount: 1 };
    const changes = compare(engine, faulty, trial);
    expect(changes).toHaveProperty("0.path", "figure.frames.0.0.0.box.y");
    expect(changes).toContainEqual({ path: "figure.comments.length", before: 1, after: 0 });
  });

  it("ignores roundoff without hiding a later difference", () => {
    const trial: Trial = { source: "Box(at=(0, 50))", operation: "recolor", pick: 0, amount: 1 };
    let y = 50.00000000000001;
    const shifted: Engine = {
      ...engine,
      frameAt(figure, now) {
        const frame = engine.frameAt(figure, now);
        for (const { look } of frame) {
          look.x = -0;
          look.y = y;
        }
        return frame;
      },
    };
    expect(compare(engine, shifted, trial)).toEqual([]);
    y = 50.01;
    expect(compare(engine, shifted, trial)).toMatchObject([{ before: 50, after: 50.01 }]);
  });

  it("names missing exports before trying edits", () => {
    const { removeObjects: _removeObjects, ...incompatible } = engine;
    expect(() => checkEngine(incompatible, "base")).toThrow(
      "Missing figure exports in base: removeObjects",
    );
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
    expect(compare(engine, faulty, trial)).toContainEqual(expected);
    const reduced = reduce(engine, faulty, trial, expected);
    expect(reduced.source).toContain("Text(days[-1])");
    expect(reduced.source).not.toContain("Circle()");
    expect(compare(engine, faulty, reduced)).toContainEqual(expected);
  });
});
