import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { removeStep } from "./remove-step";

describe("deleting a step that a loop starts", () => {
  it.each([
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
      "one round of a loop over colours",
      1,
      `
  a = Circle()
  for color in [RED, GREEN, BLUE]:
+     if color == RED:
+         continue
      step()
      a.recolor(color)
`,
    ],
    [
      "one round of a loop over places written in its own line",
      2,
      `
  a = Circle()
  for place in [(20, 20), (50, 20), (80, 20)]:
+     if place == (50, 20):
+         continue
      step()
      a.glide_to(place)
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
      "only what a round shows for a moment, when it decides a later one's colour",
      1,
      `
  color = RED
  for i in range(3):
-     step()
+     if i != 1:
+         step()
      b = Box(color=color)
+     if i == 0:
+         b.hide()
      b.fade_in()
      b.hide()
      color = BLUE
`,
    ],
    [
      "what a loop's first round clears away",
      0,
      `
- old = Text("One")
+ old = []
  for words in ["Two", "Three"]:
-     step()
+     if words != "Two":
+         step()
      old.fade_out()
      old = Text(words)
      old.fade_in()
`,
    ],
    [
      "what a function clears away, when a loop calls it",
      0,
      `
  def slide(words, old):
-     step()
+     if words != "Two":
+         step()
      old.fade_out()
      text = Text(words)
      text.fade_in()
      return text
  
- old = Text("One")
+ old = []
  for words in ["Two", "Three"]:
      old = slide(words, old)
`,
    ],
  ])("takes a step out with %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(removeStep(run(before), step)?.program.source).toBe(after);
  });
});
