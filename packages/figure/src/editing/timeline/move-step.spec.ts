import { describe, expect, it } from "vitest";

import { FIGURES, run, sidesOf } from "../../fixtures";
import { moveStep } from "./move-step";

type Move = [what: string, from: number, to: number, diff: string];

const MOVES: Move[] = [
  [
    "past the next one, with the note above it",
    1,
    2,
    `
  a = Text("a")
  b = Text("b")

- # First a
- step()
- a.pulse()
-
  step()
  b.recolor(RED)
+
+ # First a
+ step()
+ a.pulse()
`,
  ],
  [
    "to the start, after everything is made",
    1,
    0,
    `
  a = Text("a")
  b = Text("b")
- a.fade_in()
+ b.fade_in()

  step()
- b.fade_in()
+ a.fade_in()
`,
  ],
  [
    "past an empty first one",
    1,
    0,
    `
  a = Text("a")

- step()
  a.pulse()
+
+ step()
`,
  ],
  [
    "over several",
    3,
    1,
    `
  a = Text("a")
+
+ step()
+ a.pulse()

  step()
  a.recolor(RED)

  step()
  a.recolor(BLUE)
-
- step()
- a.pulse()
`,
  ],
  [
    "with its camera move",
    1,
    2,
    `
  a = WebPage("a.html")
- step()
- a.zoom_to(BOTTOM)
  step()
  a.fade_to(WHOLE)
+ step()
+ a.zoom_to(BOTTOM)
`,
  ],
];

describe("moving a step", () => {
  it.each(MOVES)("goes %s", (_, from, to, diff) => {
    const { before, after } = sidesOf(diff);
    expect(moveStep(run(before), from, to)?.program.source).toBe(after);
  });

  it("stays when a step needs what the other makes, lies on it, or comes from a loop", () => {
    const needs = run('step()\na = Text("a")\n\nstep()\na.pulse()\n');
    const lies = run('step()\nBox(solid=True)\nstep()\nText("a")\n');
    const shows = run('step()\na = WebPage("a.html")\nstep()\na.zoom_to(TOP)\n');
    const loop = run('a = Text("a")\nfor i in range(2):\n    step()\n    a.pulse()\nstep()\n');
    const moved = [
      moveStep(needs, 1, 2),
      moveStep(lies, 2, 1),
      moveStep(shows, 1, 2),
      moveStep(loop, 1, 2),
      moveStep(loop, 2, 3),
    ];
    expect(moved).toEqual([null, null, null, null, null]);
  });

  it.each([
    "Box(at=(x, 28))",
    "a.glide_to((x, 28))",
    "a.shift(x, 0)",
    "a.glide_to(row[0])",
    "for each in row:\n    a.next_to(each, DOWN)",
  ])("stays when %s would end elsewhere", (line) => {
    const made = "x = 10\na = Circle()\nrow = [Box(at=(20, 20)), Box(at=(70, 20))]\n";
    const figure = run(`${made}step()\nx, row = 30, row[::-1]\nstep()\n${line}\n`);
    expect(moveStep(figure, 2, 1)).toBeNull();
  });

  it.each(FIGURES)("comes back to where it was in %s", (_, source) => {
    const figure = run(source);
    const returned = figure.stepLengths.slice(2).flatMap((_length, index) => {
      const moved = moveStep(figure, index + 1, index + 2);
      return moved ? [moveStep(moved, index + 2, index + 1)?.program.source] : [];
    });
    expect(returned.filter((each) => each !== source)).toEqual([]);
  });
});
