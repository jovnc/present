import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import { Color } from "../../../objects/slide";
import { changeSetting } from "./settings";
import { resizeObject } from "./sizes";
import type { Setting, SettingValue } from "./ways";

type Change = [what: string, words: string, name: Setting, value: SettingValue, diff: string];

const CHANGES: Change[] = [
  [
    "in the list a loop takes its widths from",
    "1",
    "width",
    20,
    `
- widths = [10, 10]
+ widths = [10, 20]
  for i, width in enumerate(widths):
      Box(str(i), at=(20 + i * 20, 20), width=width)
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
    "in the pair a loop takes its fill from",
    "b",
    "solid",
    true,
    `
- cards = [("a", False), ("b", False)]
+ cards = [("a", False), ("b", True)]
  for i, (name, solid) in enumerate(cards):
      Box(name, at=(20 + i * 20, 20), solid=solid)
`,
  ],
  [
    "in a line of its own, when the list that holds its width also places it",
    "1",
    "width",
    20,
    `
  widths = [10, 10]
  for i, width in enumerate(widths):
-     Box(str(i), at=(20 + i * width, 20), width=width)
+     box = Box(str(i), at=(20 + i * width, 20), width=width)
+     if i == 1:
+         box.set(width=20)
`,
  ],
  [
    "in the set it already has",
    "1",
    "solid",
    true,
    `
  row = [Box(str(i), at=(20 + i * 20, 20)) for i in range(3)]
- row[1].set(width=20)
+ row[1].set(width=20, solid=True)
`,
  ],
  [
    "for one thing a function makes",
    "b",
    "bold",
    true,
    `
  def label(words, x):
-     return Text(words, at=(x, 20))
+     text = Text(words, at=(x, 20))
+     if words == "b":
+         text.set(bold=True)
+     return text
  label("a", 20)
  label("b", 60)
`,
  ],
  [
    "for one of a list, after a set it shares with others",
    "1",
    "width",
    20,
    `
  row = [Box(str(i), at=(20 + i * 20, 20)) for i in range(3)]
  row.set(width=10)
+ row[1].set(width=20)
`,
  ],
  [
    "for one of a loop, after a set it shares with others",
    "0",
    "width",
    20,
    `
  for i in range(3):
      box = Box(str(i), at=(20 + i * 20, 20))
      if i in [0, 1]:
          box.set(width=10)
+     if i == 0:
+         box.set(width=20)
`,
  ],
  [
    "for a whole row at once, with one that has its own",
    "a",
    "width",
    14,
    `
- row = [Box("a", at=(20 + i * 20, 20)) for i in range(3)]
- row[1].set(width=10)
+ row = [Box("a", at=(20 + i * 20, 20), width=14) for i in range(3)]
+ row[1].set(width=14)
`,
  ],
  [
    "on a chart one of a loop makes",
    "",
    "layer",
    1,
    `
  for i in range(1, 3):
-     Pie([i], at=(i * 30, 20))
+     pie = Pie([i], at=(i * 30, 20))
+     if i == 1:
+         pie.set(layer=1)
`,
  ],
];

const RESIZES: [what: string, diff: string, step?: number][] = [
  [
    "a thing made on its own",
    `
- box = Box("a", at=(50, 30), width=20, height=10)
+ box = Box("a", at=(55, 32), width=30, height=14)
`,
  ],
  [
    "one of a list, in one line",
    `
  row = [Box(name, at=(50 + i * 20, 30), width=20, height=10) for i, name in enumerate("ab")]
+ row[0].set(width=30, height=14).shift(5, 2)
`,
  ],
  [
    "the same one again, in the same line",
    `
  row = [Box(name, at=(50 + i * 20, 30), width=20, height=10) for i, name in enumerate("ab")]
- row[0].set(width=26, height=12).shift(3, 1)
+ row[0].set(width=30, height=14).shift(5, 2)
`,
  ],
  [
    "one that has faded in, before it does",
    `
  def card(name, x):
      box = Box(name, at=(x, 30), width=20, height=10)
+     if name == "a":
+         box.set(width=30, height=14).shift(5, 2)
      box.fade_in()
      return box
  a = card("a", 50)
  b = card("b", 70)
`,
  ],
  [
    "one that a loop of steps moves",
    `
  row = [Box(name, at=(20 + i * 30, 40), width=20, height=10) for i, name in enumerate("ab")]
+ row[0].set(width=30, height=14)
  for i in range(2):
      step()
      row[i].glide_to((50 + i * 30, 30))
+ row[0].glide_to((55, 32), duration=0)
`,
  ],
  [
    "one that a loop moves before it starts the next step",
    `
  row = [Box(name, at=(20 + i * 30, 40), width=20, height=10) for i, name in enumerate("ab")]
+ row[0].set(width=30, height=14)
  step()
  late = Text("late")
  late.fade_in()
  for i in range(2):
      if i != 0:
+         row[0].glide_to((55, 32), duration=0)
          step()
      row[i].glide_to((50 + i * 30, 30))
`,
    1,
  ],
  [
    "one that is turned",
    `
- Box("a", at=(50, 28), width=20, height=10, rotation=90)
+ Box("a", at=(48, 33), width=30, height=14, rotation=90)
`,
  ],
  [
    "one that is turned and glides in a later step",
    `
- box = Box("a", at=(20, 20), width=20, height=10, rotation=30)
+ box = Box("a", at=(20, 20), width=30, height=14, rotation=30)
  step()
- box.glide_to((50, 28))
+ box.glide_to((53.33, 32.232))
`,
  ],
  [
    "one that moves with the others",
    `
  row = [Box(name, at=(20 + i * 30, 40), width=20, height=10) for i, name in enumerate("ab")]
+ row[0].set(width=30, height=14)
  step()
  Group(row).glide_to((50, 30))
+ row[0].glide_to((40, 32), duration=0)
`,
  ],
];

const LAST = { step: Infinity, seconds: Infinity };

describe("changing a size or style of what is picked", () => {
  it.each(CHANGES)("changes it %s", (_, words, name, value, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const alike = figure.objects.filter(({ initial }) => initial.text === words);
    const picked = name === "layer" ? alike.slice(0, 1) : alike;
    const setup = changeSetting(figure, picked, LAST, name, value);
    expect(setup?.figure.program.source).toBe(after);
    expect(setup?.others).toBe(0);
  });

  it.each(RESIZES)("keeps the opposite corner still while resizing %s", (_, diff, step) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const [box] = figure.objects;
    const sizes = new Map<Setting, number>([
      ["width", 30],
      ["height", 14],
    ]);
    const end = { step: step ?? figure.stepLengths.length - 1, seconds: Infinity };
    const resized = box && resizeObject(figure, box, end, sizes, { x: -1, y: -1 });
    expect(resized?.figure.program.source).toBe(after);
    expect(resized?.others).toBe(0);
  });
});
