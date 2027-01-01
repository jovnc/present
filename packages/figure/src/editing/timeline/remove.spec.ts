import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { playsOf } from "./plays";
import { removePlay, removeStep } from "./remove";

describe("deleting from the timeline", () => {
  it("closes the gap a step leaves", () => {
    const { before, after } = sidesOf(`
  a = Text("a")
  a.fade_in()

- step()
- wait(2)
- a.pulse()
-
  step()
  a.fade_out()
`);
    expect(removeStep(run(before), 1)?.program.source).toBe(after);
  });

  it.each([
    [
      "its camera move",
      1,
      `
  a = WebPage("a.html")
- step()
- a.zoom_to(BOTTOM)
  step()
  a.zoom_to(TOP)
`,
    ],
    [
      "the page it makes, and what that page does later",
      1,
      `
  a = WebPage("a.html")
- step()
- b = WebPage("b.html")
  step()
- b.zoom_to(BOTTOM)
  Text("a")
`,
    ],
    [
      "the page it makes and brings in",
      1,
      `
  a = WebPage("a.html")
- step()
- b = WebPage("b.html")
- b.push_in(LEFT)
- b.zoom_to(BOTTOM)
  step()
  Text("a")
`,
    ],
    [
      "the page it makes and brings in on one line",
      1,
      `
  Text("a")
- step()
- WebPage("b.html").load_in()
  step()
  Text("b")
`,
    ],
    [
      "the entrance of a page made before",
      1,
      `
  a = WebPage("a.html")
  a.slide_in()
- step()
- a.load_in()
  step()
  a.zoom_to(TOP)
`,
    ],
  ])("takes a step out with %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(removeStep(run(before), step)?.program.source).toBe(after);
  });

  it("keeps a step that brings in the page a later camera moves over", () => {
    const entrance = 'a = WebPage("a.html")\nstep()\na.slide_in()\nstep()\na.zoom_to(TOP)\n';
    expect(removeStep(run(entrance), 1)).toBeNull();
  });

  it("keeps a step whose wait shares its line with other code", () => {
    const shared = 'row = []\nstep()\nwait(2); row.append("a")\nstep()\nText(len(row))\n';
    expect(removeStep(run(shared), 1)).toBeNull();
  });

  it("takes an animation out of one round of a loop", () => {
    const { before, after } = sidesOf(`
  a = Text("a")
  for i in range(4):
      step()
-     a.pulse() if i > 0 else a.recolor(RED)
+     if i != 1:
+         a.pulse() if i > 0 else a.recolor(RED)
`);
    const figure = run(before);
    const pulse = playsOf(figure).find(({ step }) => step === 2);
    expect(pulse && removePlay(figure, pulse)?.program.source).toBe(after);
  });

  it("takes out the right round when later rounds play first", () => {
    const figure = run(
      "a = Circle()\nwith together:\n    for i in range(2):\n        a.pulse(delay=2 - i * 2)\n",
    );
    const [first] = playsOf(figure);
    const left = first && removePlay(figure, first);
    expect(left && playsOf(left).map(({ start }) => start)).toEqual([2]);
  });

  it.each([
    ["new words", 'a.change_to("b")', "Text(a.text)"],
    ["a number", "for x in [20, 80]:\n    a.glide_to((x, 20))", "Box(at=(x, 40))"],
    ["a pause", "wait(2)\nfor x in [1, 2]:\n    a.pulse(duration=x)", "wait(x)"],
  ])("keeps %s that something made later reads", (_, play, later) => {
    const figure = run(`x = 5\na = Text("a")\nstep()\n${play}\nstep()\n${later}\n`);
    const [change] = playsOf(figure);
    expect([removeStep(figure, 1), change && removePlay(figure, change)]).toEqual([null, null]);
  });

  it.each([
    [
      "makes what a later one goes to",
      "row = []\nfor i in range(3):\n    step()\n    row.append(Box())\nstep()\na.glide_to(row[0])\n",
    ],
    [
      "counts how long a later one waits",
      "t = 1\nstep()\nfor t in [2, 3]:\n    a.pulse()\nstep()\nwait(t)\n",
    ],
    [
      "decides which of two later ones plays first",
      `step()
a.change_to("b")
step()
with together:
    a.pulse(delay=0 if a.text == "a" else 1)
    Circle().fade_in(delay=1 if a.text == "a" else 0)
`,
    ],
  ])("keeps a step that %s", (_, source) => {
    expect(removeStep(run(`a = Text("a")\n${source}`), 1)).toBeNull();
  });

  it("takes a step out of a loop, unless later steps need it", () => {
    const { before, after } = sidesOf(`
  a = Text("a")
  for i in range(3):
+     if i == 1:
+         continue
      step()
      a.pulse()
`);
    expect(removeStep(run(before), 2)?.program.source).toBe(after);
    const growing =
      'a = Text("a")\nfor i in range(3):\n    step()\n    a.change_to(a.text + "a")\n';
    expect(removeStep(run(growing), 2)).toBeNull();
  });
});
