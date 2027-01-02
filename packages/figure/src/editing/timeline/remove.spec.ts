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

  it.each([
    [
      "what only it shows, with everything that does later",
      `
- a = Text("a")
- a.fade_in()
- step()
- a.fade_out()
  b = Text("b")
`,
    ],
    [
      "the entrance of what later steps show",
      `
  a = Box("a", at=(20, 20))
- a.fade_in()
- step()
  b = Box("b", at=(60, 20))
  b.fade_in()
`,
    ],
    [
      "nothing that decides how later steps look",
      `
  a = Box("a", at=(20, 20))
- a.fade_in()
- wait(1)
  a.glide_to((60, 20))
- a.pulse()
- step()
  a.recolor(RED)
`,
    ],
    [
      "an arrow to what goes, and its place in a list",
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
      "the first round of a loop",
      `
  row = [Box(at=(20 + i * 30, 20)) for i in range(3)]
  for i in range(3):
-     step()
+     if i != 0:
+         step()
      row[i].pulse()
`,
    ],
    [
      "its page, when the next step brings in another",
      `
- a = WebPage("a.html")
- a.zoom_to(BOTTOM)
-
- step()
  b = WebPage("b.html")
  b.zoom_to(TOP)
`,
    ],
    [
      "its camera move, when the next step has one",
      `
  a = WebPage("a.html")
- a.zoom_to(BOTTOM)
- step()
  a.zoom_to(TOP)
`,
    ],
    [
      "no camera move that later steps still show",
      `
  a = WebPage("a.html")
  a.zoom_to(BOTTOM)
- step()
  Text("a")
`,
    ],
    [
      "the entrance of a page that comes back later",
      `
  a = WebPage("a.html")
- a.slide_in()
- step()
  b = WebPage("b.html")
  step()
  a.load_in()
`,
    ],
  ])("takes the first step out with %s", (_, diff) => {
    const { before, after } = sidesOf(diff);
    expect(removeStep(run(before), 0)?.program.source).toBe(after);
  });

  it.each([
    [
      "was made with things that stay",
      "row = [Circle() for i in range(2)]\nstep()\nrow[0].fade_out()",
    ],
    ["a later one reads", 'a = Text("a")\nstep()\na.fade_out()\nb = Text(a.text)'],
    ["is made together with a wait", 'row = []\nwait(2); row.append("a")\nstep()\nText(len(row))'],
  ])("keeps the first step when what only it shows %s", (_, source) => {
    expect(removeStep(run(source), 0)).toBeNull();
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
