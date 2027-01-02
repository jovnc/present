import { describe, expect, it, vi } from "vitest";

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
  [
    "in the list a loop takes its words from",
    "two",
    "text",
    "New",
    `
- names = ["one", "two"]
+ names = ["one", "New"]
  for i, name in enumerate(names):
      Box(name, at=(20 + i * 20, 20))
`,
  ],
  [
    "in the number its words are made from",
    "-3",
    "text",
    "99",
    `
- values = [-3, 3]
+ values = [99, 3]
  for i, value in enumerate(values):
      Box(str(value), at=(20 + i * 20, 20))
`,
  ],
  [
    "in the variable that holds its words",
    "Plan",
    "text",
    "New",
    `
- title = "Plan"
+ title = "New"
  Text(title, at=(50, 6))
`,
  ],
  [
    "for one of a loop, when the list gives other things their words",
    "two",
    "text",
    "New",
    `
  names = ["one", "two"]
  for i, name in enumerate(names):
-     Box(name, at=(20 + i * 20, 20))
+     box = Box(name, at=(20 + i * 20, 20))
+     if i == 1:
+         box.change_to("New", duration=0)
  Text(" and ".join(names), at=(50, 50))
`,
  ],
  [
    "where the thing is made, when the variable also names a web page",
    "report.html",
    "text",
    "New",
    `
  name = "report.html"
- Text(name, at=(50, 6))
+ Text("New", at=(50, 6))
  WebPage(name)
`,
  ],
  [
    "in the list a loop takes its colours from",
    "1",
    "color",
    Color.Pink,
    `
- colors = [RED, RED]
+ colors = [RED, PINK]
  for i, color in enumerate(colors):
      Box(str(i), at=(20 + i * 20, 20), color=color)
`,
  ],
  [
    "for some of a loop, when no list holds it",
    "a",
    "color",
    Color.Red,
    `
  for i, name in enumerate(["a", "b", "a"]):
-     Box(name, at=(20 + i * 20, 20))
+     box = Box(name, at=(20 + i * 20, 20))
+     if i in [0, 2]:
+         box.recolor(RED, duration=0)
`,
  ],
  [
    "for one of a loop, when the list decides more than its words",
    "two",
    "text",
    "New",
    `
  for i, name in enumerate(["one", "two"]):
      box = Box(name, at=(20 + i * 20, 20))
+     if i == 1:
+         box.change_to("New", duration=0)
      if name == "two":
          box.recolor(RED)
`,
  ],
  [
    "after an animation it shares with others",
    "1",
    "color",
    Color.Red,
    `
  row = [Text(str(i)) for i in range(3)]
  for text in row:
      text.recolor(BLUE)
+ row[1].recolor(RED, duration=0)
`,
  ],
];

const OTHER_USES = {
  "something else shows it for one step": `
Text(title, at=(50, 6))
note = Text("a", at=(50, 30))
step()
note.change_to(title)
step()
note.change_to("b")
`,
  "it also times an animation": `
a = Text(title, at=(50, 6))
a.fade_in(duration=1 if title == "Plan" else 10)
`,
  "it also orders what another thing shows": `
Text(title, at=(50, 6))
note = Text("a", at=(50, 30))
step()
note.change_to("b" if title == "Plan" else "c")
step()
note.change_to("c" if title == "Plan" else "b")
step()
note.change_to("d")
`,
  "it also places the thing": `
Text(title, at=(20 if title == "Plan" else 80, 6))
`,
  "it also sets how long a step waits": `
Text(title, at=(50, 6))
wait(1 if title == "Plan" else 10)
`,
  "it also picks what is grouped": `
a = Text(title, at=(50, 6))
b = Text("b", at=(30, 30))
c = Text("c", at=(70, 30))
Group(a, b if title == "Plan" else c)
`,
  "it also decides if a group is kept": `
Text(title, at=(50, 6))
b = Text("b", at=(30, 30))
c = Text("c", at=(70, 30))
if title == "Plan":
    pair = Group(b, c)
else:
    Group(b, c)
`,
  "it also picks what swaps": `
Text(title, at=(50, 6))
row = [Text(str(i), at=(20 + i * 20, 30)) for i in range(4)]
with together:
    row.swap(0, 1 if title == "Plan" else 2)
    row.swap(2 if title == "Plan" else 1, 3)
`,
  "it also decides which way round a swap goes": `
Text(title, at=(50, 6))
row = [Text(str(i), at=(20 + i * 20, 30)) for i in range(2)]
(row if title == "Plan" else [row[1], row[0]]).swap(0, 1)
`,
};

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

  it.each(Object.entries(OTHER_USES))(
    "leaves the variable that holds the words alone when %s",
    (_, uses) => {
      const figure = run(`title = "Plan"${uses}`);
      const picked = figure.objects.filter(({ initial }) => initial.text === "Plan");
      const setup = changeSetting(figure, picked, LAST, "text", "New");
      const changed = uses.replace("Text(title", 'Text("New"');
      expect(setup?.figure.program.source).toBe(`title = "Plan"${changed}`);
      expect(setup?.others).toBe(0);
    },
  );

  it("does not run the script for every place that holds the same words", () => {
    const measure = vi.fn<() => number>(() => 10);
    const source = `words = [${'"Plan", '.repeat(2000)}]\n"Test" in words[:1999] and list(range(90000))\nText(words[1999])\n`;
    const figure = { ...run(source), measure };
    const setup = changeSetting(figure, figure.objects, LAST, "text", "Test");
    expect(setup?.figure.objects[0]?.look.text).toBe("Test");
    expect(measure.mock.calls.length).toBeLessThan(30);
  });

  it.each([
    ["where another thing ends up", "Circle(at=(20 + sorted([n, 5]).index(n) * 20, 40))"],
    ["where another thing starts", "Circle(at=(n * 10, 40)).glide_to((50, 40))"],
    ["how long a step waits", "wait(n)"],
    ["how far an arrow reaches", "Arrow((20, 40), (n * 10, 40))"],
    [
      "which way round a swap goes",
      "row = [Circle(at=(20 + i * 20, 40)) for i in range(2)]\n(row if n == 3 else [row[1], row[0]]).swap(0, 1)",
    ],
  ])("says when a number also changes %s", (_, other) => {
    const figure = run(`n = 3\nText(str(n), at=(50, 6))\n${other}\n`);
    const setup = changeSetting(figure, figure.objects.slice(0, 1), LAST, "text", "9");
    expect(setup?.figure.program.source).toContain("n = 9\n");
    expect(setup?.others).toBeGreaterThan(0);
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
