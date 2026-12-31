import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import type { FigureObject } from "../../objects/object";
import type { Figure } from "../../run";
import { valuesOf } from "../program/write";
import { addLine, type Changed, changeLabels, changeValues, LineKind, removeLine } from "./data";

const LAST = { step: Infinity, seconds: Infinity };

type Change = (figure: Figure, chart: FigureObject) => Changed | null;

const CHANGES: [what: string, change: Change, diff: string][] = [
  [
    "the numbers of a chart, where they are written",
    (...chart) => changeValues(...chart, LAST, [2, 4.5, 6]),
    `
- data = [5, 3]
- bars = Bars(data, at=(50, 44))
+ data = [2, 4.5, 6]
+ bars = Bars(data, at=(50, 44), width=24)
`,
  ],
  [
    "the numbers it starts with, though its bars swap later",
    (figure, chart) => changeValues(figure, chart, LAST, [...(valuesOf(chart) ?? []), 9]),
    `
- bars = Bars([5, 3], at=(50, 44))
+ bars = Bars([5, 3, 9], at=(50, 44), width=24)
  bars.swap(0, 1)
`,
  ],
  [
    "the labels of a chart, one for each number",
    (...chart) => changeLabels(...chart, ["Mon", "Tue", "Wed"]),
    `
- bars = Bars([5, 3], at=(50, 44))
+ bars = Bars([5, 3], at=(50, 44), labels=["Mon", "Tue"])
`,
  ],
  [
    "its labels to none",
    (...chart) => changeLabels(...chart, ["", "", "Wed"]),
    `
- bars = Bars([5, 3], labels=["Mon", "Tue"], at=(50, 44))
+ bars = Bars([5, 3], at=(50, 44))
`,
  ],
  [
    "a row, below another",
    (...chart) => addLine(...chart, LAST, LineKind.Rows, 0),
    `
  table = Table([
      ["Name", "Score"],
+     ["", ""],
      ["Ann", 9],
- ])
+ ], at=(50, 31))
`,
  ],
  [
    "a column, after the last",
    (...chart) => addLine(...chart, LAST, LineKind.Columns, 1),
    `
- table = Table([["Name", "Score"], ["Ann", 9]])
+ table = Table([["Name", "Score", ""], ["Ann", 9, ""]])
`,
  ],
  [
    "a row fewer",
    (...chart) => removeLine(...chart, LAST, LineKind.Rows, 0),
    `
- table = Table([["Name", "Score"], ["Ann", 9]], at=(50, 28))
+ table = Table([["Ann", 9]], at=(50, 25))
`,
  ],
];

describe("changing what a chart shows", () => {
  it.each(CHANGES)("changes %s", (_, change, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const [chart] = figure.objects;
    expect(chart && change(figure, chart)?.figure.program.source).toBe(after);
  });

  it("never changes another chart's labels instead", () => {
    const figure = run(`
labels = ["1,000"]
def quarters():
    labels = ["Q1", "Q2"]
    Bars([1, 2], labels=labels)
quarters()
Bars([3, 4], labels=labels)
`);
    const chart = figure.objects.findLast(({ parts }) => parts.length > 0);
    expect(chart && changeLabels(figure, chart, ["1", "000"])).toBeNull();
  });

  it("says when other charts changed too", () => {
    const figure = run(
      "values = [1, 2]\nBars(values)\nBars(values)\nPlot(values)\nif len(values) == 2:\n    Pie(values)\n",
    );
    const [chart] = figure.objects;
    expect(chart && changeValues(figure, chart, LAST, [3, 4, 5])?.others).toBe(3);
  });

  it("leaves alone what the code works out", () => {
    const figure = run("n = 3\nbars = Bars([n, n + 1])");
    const [chart] = figure.objects;
    expect(chart && changeValues(figure, chart, LAST, [1, 2])).toBeNull();
  });
});
