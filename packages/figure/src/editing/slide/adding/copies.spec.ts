import { describe, expect, it } from "vitest";

import { measure, run, sidesOf } from "../../../fixtures";
import type { Point } from "../../../objects/slide";
import { blankFigure } from "../../../run";
import { copyObjects, pasteObjects } from "./copies";

const COPIES: [what: string, picked: number[] | string, diff: string, place?: { at: Point }][] = [
  [
    "past two earlier copies",
    [0],
    `
  app = Box("App", at=(25, 15))
  app2 = Box("App", at=(28, 18))
  app3 = Box("App", at=(31, 21))
+ app4 = Box("App", at=(34, 24))
`,
  ],
  [
    "a cut box back to its place despite a nearby box and a circle there",
    'app = Box("App", at=(25, 15))',
    `
  Circle(at=(25, 15))
  Box(at=(25, 16))
+ app = Box("App", at=(25, 15))
`,
  ],
  [
    "in place when the original has faded out by the end of the step",
    'app = Box("App", at=(25, 15))',
    `
  app = Box("App", at=(25, 15))
  step()
  app.fade_out()
+ app2 = Box("App", at=(25, 15))
`,
  ],
  [
    "a pair together past a box in the way of the second",
    [0, 1],
    `
  a = Box("a", at=(20, 20))
  b = Box("b", at=(50, 20))
  Box("other", at=(53, 23))
+ a2 = Box("a", at=(26, 26))
+ b2 = Box("b", at=(56, 26))
`,
  ],
  [
    "an arrow by itself, clear of the one it was joined as",
    [2],
    `
  a = Box("a", at=(20, 20))
  b = Circle("b", at=(50, 45))
  link = Arrow(a, b)
+ arrow = Arrow(at=(30.92, 29.6), to=(48.698, 44.415))
`,
  ],
  [
    "left-aligned text past longer text that starts at the same place",
    [0],
    `
  text = Text("hi", at=(20, 20), align=LEFT)
  text2 = Text("hi there", at=(23, 23), align=LEFT)
+ text3 = Text("hi", at=(26, 26), align=LEFT)
`,
  ],
  [
    "a pair with the middle of its bounds at the menu",
    [0, 1],
    `
  a = Circle(at=(20, 20), radius=2)
  b = Circle(at=(40, 20), radius=6)
+ a2 = Circle(at=(48, 30), radius=2)
+ b2 = Circle(at=(68, 30), radius=6)
`,
    { at: { x: 60, y: 30 } },
  ],
  [
    "a row by the loop that makes it",
    [0, 1],
    `
  row = [Text(str(i), at=(20 + i * 10, 20)) for i in range(2)]
+ row2 = [Text(str(i), at=(23 + i * 10, 23)) for i in range(2)]
`,
  ],
  [
    "a row with the size one of it was given later",
    [0, 1],
    `
  row = [Box(str(i), at=(20 + i * 30, 20), width=10) for i in range(2)]
+ row2 = [Box(str(i), at=(23 + i * 30, 23), width=10) for i in range(2)]
+ row2[1].set(width=16)
  row[1].set(width=16)
`,
  ],
  [
    "a row with the place and colour one of it was given later",
    [0, 1],
    `
  row = [Box(str(i), at=(20 + i * 30, 20)) for i in range(2)]
+ row2 = [Box(str(i), at=(23 + i * 30, 23)) for i in range(2)]
+ row2[1].shift(0, 10)
+ row2[1].recolor(RED, duration=0)
  row[1].shift(0, 10)
  row[1].recolor(RED, duration=0)
`,
  ],
  [
    "a table with the colour one cell was given later",
    [0],
    `
  table = Table([["a", "b"], ["1", "2"]], at=(30, 20))
+ table2 = Table([["a", "b"], ["1", "2"]], at=(33, 23))
+ table2[0][1].recolor(RED, duration=0)
  table[0][1].recolor(RED, duration=0)
`,
  ],
  [
    "one by what it looks like when its line would now say something else",
    [0],
    `
  name = "one"
  a = Text(name, at=(20, 20))
  name = "two"
  b = Text(name, at=(60, 20))
+ text = Text("one", at=(23, 23))
`,
  ],
  [
    "one that has moved from where it is now",
    [0],
    `
  a = Box("a", at=(20, 20))
  step()
  a.glide_to((60, 40))
+ box = Box("a", at=(63, 43))
`,
  ],
  [
    "a chart in the colour its bars have now",
    [0],
    `
  bars = Bars([1, 2], at=(30, 20))
  step()
  bars.recolor(RED)
+ bars2 = Bars([1, 2], at=(33, 23), width=24, color=RED)
`,
  ],
  [
    "one that shares its size with another by what it looks like",
    [0],
    `
  a = Box("a", at=(20, 20))
  b = Box("b", at=(50, 20))
+ box = Box("a", at=(23, 23), width=16)
  Group(a, b).set(width=16)
`,
  ],
  [
    "one that got its size through another name by what it looks like",
    [0],
    `
  a = Box("a", at=(20, 20), width=10)
  alias = a
  alias.set(width=30)
  Text("other", at=(70, 40))
+ box = Box("a", at=(23, 23), width=30)
`,
  ],
  [
    "one without what is made in the line that gives it its size",
    [0],
    `
  a = Box("a", at=(20, 20), width=10)
  pair = [a.set(width=30), Box("b", at=(60, 20))]
+ box = Box("a", at=(23, 23), width=30)
`,
  ],
  [
    "one without moving what the line that gives it its size also moves",
    [0],
    `
  a = Box("a", at=(20, 20), width=10)
  b = Box("b", at=(60, 20))
+ box = Box("a", at=(23, 23), width=30)
  pair = [a.set(width=30), b.shift(5, 0)]
`,
  ],
  [
    "one without waiting again, when the line that gives it its size also waits",
    [0],
    `
  a = Box("a", at=(20, 20), width=10)
+ box = Box("a", at=(23, 23), width=30)
  pair = [a.set(width=30), wait(5)]
`,
  ],
  [
    "one without delaying what plays after the line that gives it its size",
    [0],
    `
  a = Box("a", at=(20, 20), width=10)
  b = Box("b", at=(60, 20))
+ box = Box("a", at=(23, 23), width=30)
  a.set(width=30).fade_in()
  b.fade_in()
`,
  ],
  [
    "one without moving a web page again in a later step",
    [0],
    `
  page = WebPage("a.html")
  a = Box("a", at=(20, 20), width=10)
  pair = [a.set(width=30), page.zoom_to(BOTTOM)]
  step()
+ box = Box("a", at=(23, 23), width=30)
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
  it.each(COPIES)("copies %s", (_, picked, diff, place) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const step = figure.stepLengths.length - 1;
    const copied =
      typeof picked === "string"
        ? picked
        : copyObjects(
            figure,
            figure.objects.filter(({ id }) => picked.includes(id)),
            { step, seconds: Infinity },
          );
    const pasted = pasteObjects(figure, copied, step, place);
    expect(pasted?.figure.program.source).toBe(after);
  });

  it("writes out what another figure couldn't work out", () => {
    const figure = run("x = 20\nstep()\nbox = Box(at=(x, 20))\n");
    const last = { step: 1, seconds: Infinity };
    const another = { figure: blankFigure(measure), step: 0 };
    const copied = copyObjects(figure, figure.objects, last, another);
    expect(copied).toBe("box2 = Box(at=(20, 20))");
  });

  it("writes out what would say something else in the step it is pasted in", () => {
    const figure = run('name = "one"\na = Text(name, at=(20, 20))\nstep()\nname = "two"\n');
    const first = { step: 0, seconds: Infinity };
    const copied = copyObjects(figure, figure.objects, first, { figure, step: 1 });
    expect(copied).toBe('text = Text("one", at=(20, 20))');
  });
});
