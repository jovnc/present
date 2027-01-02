import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { removeStep } from "./remove-step";

describe("deleting a step", () => {
  it.each([
    [
      "the last thing it clears handed to a group",
      1,
      `
  a = Text("a")

- step()
- Group(a).fade_out()
- b = Text("b")
- b.fade_in()
-
  step()
- Group(b).fade_out()
+ Group(a).fade_out()
  c = Text("c")
  c.fade_in()
`,
    ],
    [
      "what it clears handed to the function that starts the next one",
      1,
      `
  def turn(old, title):
      step()
      Group(old).fade_out()
      heading = Text(title)
      heading.fade_in()
      return heading

  a = Text("a")
  b = Text("b")
- head = turn([a, b], "c")
- c = Box("c")
- c.grow()
- head = turn([head, c], "d")
+ head = turn([a, b], "d")
  d = Circle()
`,
    ],
    [
      "a fade of its own for what it clears, when the next one clears nothing",
      1,
      `
  def turn(thing):
      step()
      thing.fade_in()

  a = Text("a")
- b = Text("b")
- turn(b)
- a.fade_out()
  turn(Text("c"))
- b.fade_out()
+ a.fade_out()
`,
    ],
    [
      "what comes in and stays, in with the next one",
      1,
      `
  a = Box("a", at=(20, 20))

  step()
  b = Box("b", at=(50, 20))
  b.fade_in()
-
- step()
  c = Box("c", at=(80, 20))
  c.fade_in()
`,
    ],
    [
      "a colour that stays but no pulse",
      1,
      `
  a = Box("a")
  step()
  a.recolor(RED)
- a.pulse()
- step()
  a.grow()
`,
    ],
    [
      "what it makes for a later one to read",
      1,
      `
  a = Text("a")
  row = []
  step()
  for i in range(3):
-     a.pulse()
      row.append(Box(at=(20 + i * 30, 20)))
- step()
  a.glide_to(row[0])
`,
    ],
    [
      "the heading above what goes, and not the one above what stays",
      1,
      `
  # One
  a = Text("a")

- # Two
- step()
- a.pulse()
-
  # Three
  step()
  a.recolor(RED)
`,
    ],
    [
      "a thing made at the top that only the last one shows",
      2,
      `
  a = Box("a", at=(20, 20))
- b = Box("b", at=(60, 20))
- link = Arrow(a, b)
  step()
  a.recolor(RED)
- step()
- b.fade_in()
- link.draw()
`,
    ],
    [
      "a thing hidden that is made in a row with others",
      1,
      `
  row = [Box(at=(20 + i * 30, 20)) for i in range(3)]
+ row[2].hide()
  step()
- row[2].fade_in()
- step()
  row[0].recolor(RED)
- row[2].fade_out()
`,
    ],
    [
      "one round of a loop that later rounds don't need",
      2,
      `
  a = Text("a")
  for i in range(3):
+     if i == 1:
+         continue
      step()
      a.pulse()
`,
    ],
    [
      "a list with nothing in it for the function that starts the next one",
      0,
      `
  def turn(old, title):
-     step()
+     if old:
+         step()
      Group(old).fade_out()
      heading = Text(title)
      heading.fade_in()
      return heading

- a = Text("a")
- head = turn([a], "b")
+ head = turn([], "b")
  head = turn([head], "c")
`,
    ],
    [
      "what only it shows, with everything that does later",
      0,
      `
- a = Text("a")
- a.fade_in()
- step()
- a.fade_out()
  b = Text("b")
`,
    ],
    [
      "the entrance of what stays, in the next one",
      0,
      `
  a = Box("a", at=(20, 20))
  a.fade_in()
- step()
  b = Box("b", at=(60, 20))
  b.fade_in()
`,
    ],
    [
      "a move that stays but no wait or pulse",
      0,
      `
  a = Box("a", at=(20, 20))
  a.fade_in()
- wait(1)
  a.glide_to((60, 20))
- a.pulse()
- step()
  a.recolor(RED)
`,
    ],
    [
      "an arrow to what goes, and its place in a list",
      0,
      `
- a = Box("a", at=(20, 20))
  b = Box("b", at=(60, 20))
- link = Arrow(a, b)
- for each in [a, b]:
+ for each in [b]:
      each.recolor(RED)
- step()
- a.fade_out()
  b.pulse()
`,
    ],
    [
      "only what a round shows, when it decides if later things are solid",
      1,
      `
  is_solid = False
  old = []
  for i in range(3):
-     step()
+     if i != 1:
+         step()
      Group(old).fade_out()
      b = Box(solid=is_solid)
+     if i == 0:
+         b.hide()
      b.fade_in()
      old = [b]
      is_solid = True
`,
    ],
    [
      "only the start of a round that decides what plays first in later ones",
      1,
      `
  a = Box()
  b = Box()
  is_late = True
  for i in range(3):
-     step()
+     if i != 1:
+         step()
      with together:
          a.pulse(delay=1 if is_late else 0)
          b.pulse(delay=0 if is_late else 1)
      is_late = False
`,
    ],
    [
      "its own things, and not one that a later step shows only for a moment",
      0,
      `
- a = Text("a")
  b = Box()
- step()
  b.fade_in()
  b.hide()
- a.fade_out()
  step()
  Text("done")
`,
    ],
  ])("takes a step out with %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(removeStep(run(before), step)?.program.source).toBe(after);
  });

  it.each([
    ["shares a line with what stays", 1, "step(); a.recolor(RED)\nstep(); a.pulse()"],
    ["shows what a later one reads", 0, "step()\na.fade_out()\nb = Text(a.text)"],
  ])("keeps a step that %s", (_, step, source) => {
    expect(removeStep(run(`a = Text("a")\n${source}\n`), step)).toBeNull();
  });

  it("keeps the only step", () => {
    expect(removeStep(run('Text("a")'), 0)).toBeNull();
  });

  it.each([
    ["in the middle", 1],
    ["at the start", 0],
    ["at the end", 2],
  ])("leaves no wider gap than the code has, for a step %s", (_, step) => {
    const parts = [
      'Text("a").fade_out()',
      'step()\nText("b").fade_out()',
      'step()\nText("c").fade_out()',
    ];
    const left = parts.toSpliced(step, 1).join("\n\n\n");
    const removed = removeStep(run(`${parts.join("\n\n\n")}\n`), step);
    expect(removed?.program.source).toBe(`${left.replace(/^step\(\)\n/, "")}\n`);
  });
});
