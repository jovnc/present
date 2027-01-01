import { describe, expect, it } from "vitest";

import { measure, run, sidesOf } from "../../../fixtures";
import { blankFigure } from "../../../run";
import { copyObjects, pasteObjects } from "./copies";

const LAST = { step: 0, seconds: Infinity };

const COPIES: [what: string, picked: number[], diff: string][] = [
  [
    "a row by the loop that makes it",
    [0, 1],
    `
  row = [Text(str(i), at=(20 + i * 10, 20)) for i in range(2)]
+ row2 = [Text(str(i), at=(23 + i * 10, 23)) for i in range(2)]
`,
  ],
  [
    "one of a row by what it looks like",
    [1],
    `
  row = [Text(str(i), at=(20 + i * 10, 20)) for i in range(2)]
+ text = Text("1", at=(33, 23))
`,
  ],
  [
    "what a function makes by what it looks like, so that it can move on its own",
    [0],
    `
  def plate(name):
      Text(name, at=(50, 14), color=BLUE)

  plate("one")
  plate("two")
+ text = Text("one", at=(53, 17), color=BLUE)
`,
  ],
  [
    "an arrow without its ends as one that joins nothing",
    [2],
    `
  one = Circle(at=(20, 20), radius=4)
  two = Circle(at=(40, 20), radius=4)
  link = Arrow(one, two)
+ arrow = Arrow(at=(27.6, 23), to=(38.4, 23))
`,
  ],
  [
    "an arrow with one of its ends as one that joins the copy",
    [1, 2],
    `
  one = Circle(at=(20, 20), radius=4)
  two = Circle(at=(40, 20), radius=4)
  link = Arrow(one, two)
+ two2 = Circle(at=(43, 23), radius=4)
+ link2 = Arrow(one, two2)
`,
  ],
];

describe("copying", () => {
  it.each(COPIES)("copies %s", (_, picked, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const objects = figure.objects.filter(({ id }) => picked.includes(id));
    const pasted = pasteObjects(figure, copyObjects(figure, objects, LAST), 0);
    expect(pasted?.figure.program.source).toBe(after);
  });

  it("writes out what another figure couldn't work out", () => {
    const figure = run("x = 20\nstep()\nbox = Box(at=(x, 20))\n");
    const last = { step: 1, seconds: Infinity };
    const copied = copyObjects(figure, figure.objects, last, blankFigure(measure));
    expect(copied).toBe("box2 = Box(at=(20, 20))");
  });
});
