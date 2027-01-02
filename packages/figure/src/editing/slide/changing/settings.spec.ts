import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import { Color } from "../../../objects/slide";
import { changeSetting, resizeObject } from "./settings";
import type { Setting, SettingValue } from "./ways";

type Change = [what: string, words: string, name: Setting, value: SettingValue, diff: string];

const CHANGES: Change[] = [
  [
    "where the thing is made",
    "a",
    "color",
    Color.Red,
    `
- a = Text("a", at=(20, 20))
+ a = Text("a", at=(20, 20), color=RED)
`,
  ],
  [
    "first in a thing that had no words",
    "",
    "text",
    "Todo",
    `
- a = Box(at=(20, 20))
+ a = Box("Todo", at=(20, 20))
`,
  ],
  [
    "in the call to a function, not in the function",
    "B",
    "text",
    "Bee",
    `
  def node(name, x):
      return Circle(name, at=(x, 20))
  a = node("A", 20)
- b = node("B", 40)
+ b = node("Bee", 40)
`,
  ],
  [
    "for one of a row",
    "1",
    "color",
    Color.Red,
    `
  row = [Text(str(i)) for i in range(3)]
+ row[1].recolor(RED, duration=0)
`,
  ],
  [
    "in the list a chart is made from",
    "",
    "value",
    9,
    `
- heights = [5, 5]
+ heights = [9, 5]
  bars = Bars(heights)
`,
  ],
  [
    "in the animation that set it last",
    "a",
    "color",
    Color.Red,
    `
  a = Text("a", color=BLUE)
- a.recolor(GREEN)
+ a.recolor(RED)
`,
  ],
];

describe("changing a setting", () => {
  it.each(CHANGES)("changes it %s", (_, words, name, value, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const alike = figure.objects.filter(({ initial }) => initial.text === words);
    const picked = name === "value" ? alike.slice(1, 2) : alike;
    const setup = changeSetting(figure, picked, LAST, name, value);
    expect(setup?.figure.program.source).toBe(after);
    expect(setup?.others).toBe(0);
  });

  it("keeps the opposite corner still while resizing", () => {
    const figure = run("box = Box(at=(50, 30), width=20, height=10)\n");
    const [box] = figure.objects;
    const sizes = new Map<Setting, number>([
      ["width", 30],
      ["height", 14],
    ]);
    const resized = box && resizeObject(figure, box, LAST, sizes, { x: -1, y: -1 });
    expect(resized?.figure.program.source).toBe("box = Box(at=(55, 32), width=30, height=14)\n");
  });
});

const LAST = { step: Infinity, seconds: Infinity };
