import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import type { FigureObject } from "../../../objects/object";
import type { Figure } from "../../../run";
import { valuesOf } from "../../program/write";
import { addLine, type Changed, changeRows, changeValues, LineKind, removeLine } from "./data";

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
    "one number, though the code works out another",
    (figure, chart) => changeValues(figure, chart, LAST, [7, 3]),
    `
  n = 3
- bars = Bars([5, n])
+ bars = Bars([7, n])
`,
  ],
  [
    "the labels of a chart",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Tue 3"), true),
    `
- bars = Bars([5, 3], at=(50, 44))
+ bars = Bars([5, 3], at=(50, 44), labels=["Mon", "Tue"])
`,
  ],
  [
    "its labels to none",
    (...chart) => changeRows(...chart, LAST, rowsOf(" 5", " 3"), true),
    `
- bars = Bars([5, 3], labels=["Mon", "Tue"], at=(50, 44))
+ bars = Bars([5, 3], at=(50, 44))
`,
  ],
  [
    "the last number and its label together, when they go",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Tue 3"), false),
    `
- bars = Bars([5, 3, 9], labels=["Mon", "Tue", "Wed"], width=24)
+ bars = Bars([5, 3], labels=["Mon", "Tue"], width=24)
`,
  ],
  [
    "the last number, and leaves labels that other things can read",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Tue 3"), false),
    `
  days = ["Mon", "Tue", "Wed"]
- Plot([5, 3, 9], labels=days)
+ Plot([5, 3], labels=days)
  Text(days[-1])
  Box(at=(len(days) * 10, 20))
`,
  ],
  [
    "one number, and lets the code work out its label again",
    (...chart) => changeRows(...chart, LAST, rowsOf("5 7", "B 3"), false),
    `
- data = [5, 3]
+ data = [7, 3]
  Bars(data, labels=[str(data[0]), "B"])
`,
  ],
  [
    "the last number, and leaves labels the code works out",
    (...chart) => changeRows(...chart, LAST, rowsOf("5 5", "B 3"), false),
    `
- Bars([5, 3, 9], labels=[str(5), "B", "C"], width=24)
+ Bars([5, 3], labels=[str(5), "B", "C"], width=24)
`,
  ],
  [
    "a middle number, and leaves labels that other things can read",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Wed 9"), false),
    `
  days = ["Mon", "Tue", "Wed"]
- Plot([5, 3, 9], labels=days)
+ Plot([5, 9], labels=["Mon", "Wed"])
  Text(days[-1])
  Box(at=(len(days) * 10, 20))
`,
  ],
  [
    "the order of equal numbers, and leaves labels that other things can read",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Wed 3", "Tue 3"), false),
    `
  days = ["Mon", "Tue", "Wed"]
- Plot([5, 3, 3], labels=days)
+ Plot([5, 3, 3], labels=["Mon", "Wed", "Tue"])
  Text(days[-1])
`,
  ],
  [
    "one number more, and leaves labels that other things can read",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Tue 3", " 3"), false),
    `
  days = ["Mon", "Tue", "Wed"]
- Plot([5, 3], labels=days)
+ Plot([5, 3, 3], labels=["Mon", "Tue"])
  Text(days[-1])
  Box(at=(len(days) * 10, 20))
`,
  ],
  [
    "a label where it is written, when it is only renamed",
    (...chart) => changeRows(...chart, LAST, rowsOf("Mon 5", "Sun 3"), true),
    `
- days = ["Mon", "Tue"]
+ days = ["Mon", "Sun"]
  Plot([5, 3], labels=days)
`,
  ],
  [
    "a number and its label together, when one goes",
    (...chart) => changeRows(...chart, LAST, rowsOf("Tue 3", "Mon 5"), false),
    `
- bars = Bars([5, 4, 3], labels=["Mon", "", "Tue"], width=24)
+ bars = Bars([3, 5], labels=["Tue", "Mon"], width=24)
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

function rowsOf(...rows: string[]) {
  return rows.map((row) => {
    const [label = "", value] = row.split(" ");
    return { label, value: Number(value) };
  });
}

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
    expect(chart && changeRows(figure, chart, LAST, rowsOf("1 3", "000 4"), true)).toBeNull();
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
