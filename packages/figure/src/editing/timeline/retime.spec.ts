import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { playsOf, type Timing } from "./plays";
import { retimer } from "./retime";

type Drag = [how: string, index: number, to: Partial<Timing>, diff: string];

const ALONE: Drag[] = [
  [
    "onto the one after it",
    0,
    { start: 0.6, end: 1.2 },
    `
- a.fade_in()
- b.fade_in()
+ wait(0.6)
+ with together:
+     a.fade_in()
+     b.fade_in()
`,
  ],
  [
    "later than everything",
    2,
    { start: 2, end: 2.6 },
    `
  a.fade_in()
  b.fade_in()
- c.pulse(RED)
+ c.pulse(RED, delay=0.8)
`,
  ],
  [
    "by its right edge",
    0,
    { end: 1 },
    `
- b.fade_in()
+ b.fade_in(duration=1)
`,
  ],
  [
    "by its right edge, with its length given by place",
    1,
    { end: 1.5 },
    `
  a.fade_in()
- b.recolor(RED, 0.5)
+ b.recolor(RED, 0.9)
`,
  ],
  [
    "out of a block that plays together",
    1,
    { start: 0.6, end: 1.2 },
    `
  with together:
      a.fade_in()
-     b.grow(duration=0.6)  # the box
+     b.grow(duration=0.6, delay=0.6)  # the box
`,
  ],
  [
    "onto the one before it, with the line that sets its colour",
    1,
    { start: 0, end: 0.6 },
    `
  paint = RED
- a.pulse()
- paint = BLUE
- Box(color=paint).fade_in()
+ with together:
+     a.pulse()
+     paint = BLUE
+     Box(color=paint).fade_in()
`,
  ],
  [
    "into the next step, before a line that changes where it goes",
    0,
    { step: 1 },
    `
  x = 10
- a.glide_to((x, 28))
  step()
+ a.glide_to((x, 28))
  x = 40
`,
  ],
  [
    "into the next step, with the loop it plays in",
    0,
    { step: 1 },
    `
  row = [a, b]
- for i in range(2):
-     paint = [RED, BLUE][i]
-     row[i].recolor(paint)
  step()
+ for i in range(2):
+     paint = [RED, BLUE][i]
+     row[i].recolor(paint)
  row = [b, a]
`,
  ],
  [
    "into the next step, before a name its loop would change",
    0,
    { step: 1 },
    `
- for each in [a, b]:
-     each.pulse()
  step()
+ for each in [a, b]:
+     each.pulse()
  each = a
  step()
  Arrow(each, c)
`,
  ],
  [
    "into the next step, after what plays there, leaving the pause next to it",
    0,
    { step: 1, start: 0.6, end: 1.2 },
    `
+ texts = []
  if True:
-     Text("d").fade_in()
+     text = Text("d")
+     texts.append(text)
      wait(2)
  step()
  Text("e").fade_in()
+ text.fade_in()
`,
  ],
  [
    "into the step before, made above a line that changes where it goes",
    0,
    { step: 1 },
    `
  x = 20
  step()
+ d = Text("d", at=(x, 28))
  x = 70
+ d.fade_in()
  step()
  x = 20
- d = Text("d", at=(x, 28))
- d.fade_in()
`,
  ],
  [
    "into the step before, without the delay that its code works out",
    1,
    { step: 0, start: 0.6, end: 1.2 },
    `
  a.pulse()
+ text = Text("d")
+ text.fade_in()
  step()
- Text("d").fade_in(delay=1 / 2)
`,
  ],
  [
    "into the step before",
    1,
    { step: 0, start: 0.6, end: 1.2 },
    `
  a.fade_in()
+ b.fade_in()
  step()
- b.fade_in()
`,
  ],
  [
    "into the step before, with the line that makes it",
    1,
    { step: 0, start: 0.6, end: 1.2 },
    `
  a.fade_in()
+ b = Pie([2, 1]).fade_in()
  step()
- b = Pie([2, 1]).fade_in()
`,
  ],
  [
    "into the step before, with its note, past shapes that don't cover it",
    0,
    { step: 0 },
    `
+ Arrow((62, 44), (90, 10)).draw()  # Last
  step()
  Box(at=(66, 44), solid=True).hide()
  Pie([1, 1], at=(50, 28), radius=15)
  half = Pie([1, 1], at=(60, 40), radius=8)
  half[0].hide()
  Diamond(at=(80, 40), width=20, height=20, solid=True)
- Arrow((62, 44), (90, 10)).draw()  # Last
`,
  ],
];

const MADE = `a = Circle()
b = Box()
c = Star()
`;

describe("dragging an animation in time", () => {
  it.each(ALONE)("moves just that one %s", (_, index, to, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(MADE + before);
    const [play] = playsOf(figure).slice(index);
    const { step = 0, start = 0, end = 0 } = play ?? {};
    const retimed = play && retimer(figure, play)({ step, start, end, ...to });
    expect(retimed?.figure.program.source).toBe(MADE + after);
    expect(retimed?.isAlone).toBe(true);
  });

  it.each([
    [
      "in a loop",
      "row = [a, b]\nfor each in row:\n    each.fade_in()\nrow[0].pulse()\n",
      { start: 0.5, end: 1.7 },
      "wait(0.5)\nfor each in row:",
    ],
    ["in turn", "a.fade_in()\nb.fade_in()\n", { start: 0, end: 1 }, "a.fade_in(duration=1)\n"],
    [
      "in the step it goes to",
      "for each in [a, b]:\n    each.pulse()\nstep()\nc.pulse()\n",
      { step: 1, start: 0, end: 1.2 },
      "step()\nfor each in [a, b]:\n    each.pulse()\nc.pulse()\n",
    ],
  ])("says when others %s had to move too", (_, source, to, written) => {
    const figure = run(MADE + source);
    const [play] = playsOf(figure);
    const retimed = play && retimer(figure, play)({ step: 0, ...to });
    expect(retimed?.figure.program.source).toContain(written);
    expect(retimed?.isAlone).toBe(false);
  });

  it.each([
    [
      "set a time the code works out",
      "for i in range(3):\n    Circle().fade_in(duration=0.2 + i / 10)\n",
      { step: 0, start: 0, end: 1.5 },
    ],
    [
      "leave behind words that read what its loop counts",
      "n = 0\nfor i in range(3):\n    n += 1\n    a.pulse()\nText(n)\nstep()\n",
      { step: 1, start: 0, end: 1.8 },
    ],
    [
      "cut short a pause that waits for what its loop counts",
      "n = 0\nfor i in range(3):\n    n += 1\n    a.pulse()\nstep()\nwait(n)\nstep()\n",
      { step: 2, start: 0, end: 1.8 },
    ],
    [
      "bring along what its line also makes",
      "step()\nrow = [Box(), Star()]\nrow[0].fade_in()\n",
      { step: 0, start: 0, end: 0.6 },
    ],
    [
      "put it behind a card made in between",
      'step()\nBox(solid=True)\nText("b").fade_in()\n',
      { step: 0, start: 0, end: 0.6 },
    ],
    [
      "put it behind a bar made in between",
      'step()\nBars([5], at=(50, 40))\nText("5", at=(50, 28)).fade_in()\n',
      { step: 0, start: 0, end: 0.6 },
    ],
    [
      "change which shapes a group holds",
      "each = c\nstep()\nGroup(each, a)\nc.pulse()\nstep()\nfor each in [b, a]:\n    each.pulse()\n",
      { step: 1, start: 0, end: 1.2 },
    ],
    [
      "take a pause along",
      "step()\nif True:\n    paint = BLUE\n    a.pulse(paint)\n    wait(2)\n",
      { step: 0, start: 0, end: 0.6 },
    ],
    [
      "make it in another colour",
      "paint = RED\nstep()\npaint = BLUE\nBox(color=paint).fade_in()\n",
      { step: 0, start: 0, end: 0.6 },
    ],
  ])("refuses to %s", (_, source, to) => {
    const figure = run(MADE + source);
    const play = playsOf(figure).at(-1);
    expect(play && retimer(figure, play)(to)).toBeNull();
  });
});
