import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { playsOf } from "./plays";
import { removePlay } from "./remove";

describe("deleting from the timeline", () => {
  it.each([
    [
      "out of one round of a loop",
      2,
      `
  a = Text("a")
  for i in range(4):
      step()
-     a.pulse() if i > 0 else a.recolor(RED)
+     if i != 1:
+         a.pulse() if i > 0 else a.recolor(RED)
`,
    ],
    [
      "off a group, and keeps the things made right inside it",
      0,
      `
- Group(Box(), Circle()).fade_in()
+ Group(Box(), Circle())
`,
    ],
  ])("takes an animation %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const play = playsOf(figure).find((each) => each.step === step);
    expect(play && removePlay(figure, play)?.program.source).toBe(after);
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
    expect(change && removePlay(figure, change)).toBeNull();
  });
});
