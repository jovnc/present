import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import type { FigureObject, Moment } from "../../../objects/object";
import type { Figure } from "../../../run";
import { dropAt } from "../moving/drops";
import { alignObjects, layerFor, moverFor, scaleObjects, spreadObjects } from "./arrange";

type Arrange = (figure: Figure, picked: readonly FigureObject[], moment: Moment) => Figure | null;

const LAST = { step: Infinity, seconds: Infinity };

const ARRANGED: [what: string, arrange: Arrange, diff: string][] = [
  [
    "lines several things up by their left sides",
    (...args) => alignObjects(...args, { axis: "x", share: -0.5 }),
    `
  a = Box(at=(20, 10), width=10)
- b = Box(at=(50, 30), width=20)
+ b = Box(at=(25, 30), width=20)
`,
  ],
  [
    "puts one thing in the middle of the slide",
    (...args) => alignObjects(...args, { axis: "x", share: 0 }),
    `
- a = Box(at=(20, 10))
+ a = Box(at=(50, 10))
`,
  ],
  [
    "moves what follows only as far as it should go",
    (...args) => alignObjects(...args, { axis: "x", share: 0 }),
    `
- a = Box(at=(20, 10), width=10)
- b = Box(width=10).next_to(a, RIGHT)
+ a = Box(at=(26, 10), width=10)
+ b = Box(width=10).next_to(a, RIGHT).shift(-12, 0)
`,
  ],
  [
    "spaces things evenly, keeping the outer ones still",
    (...args) => spreadObjects(...args, "x"),
    `
  a = Box(at=(10, 10), width=10)
- b = Box(at=(30, 10), width=10)
+ b = Box(at=(45, 10), width=10)
  c = Box(at=(80, 10), width=10)
`,
  ],
  [
    "makes several things larger together",
    (...args) => scaleObjects(...args, { x: 10, y: 10 }, 2),
    `
- a = Box("a", at=(20, 20), width=12, height=10)
- b = Text("b", at=(30, 20))
- c = Line(at=(10, 10), to=(30, 10))
+ a = Box("a", at=(30, 30), width=24, height=20)
+ b = Text("b", at=(50, 30), size=8)
+ c = Line(at=(10, 10), to=(50, 10))
`,
  ],
];

describe("arranging things", () => {
  it.each(ARRANGED)("%s", (_, arrange, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    expect(arrange(figure, figure.objects, LAST)?.program.source).toBe(after);
  });

  it("finds the nearest layer in front of or behind everything else", () => {
    const figure = run("a = Circle()\nb = Circle(layer=2)\nc = Circle(layer=2)");
    const layers = figure.objects.map((object) =>
      [true, false].map((isFront) => layerFor(figure, [object], LAST, isFront)),
    );
    expect(layers).toEqual([
      [3, null],
      [3, -1],
      [null, -1],
    ]);
  });
});

it("moves the things an arrow joins, when the arrow can't move by itself", () => {
  const { before, after } = sidesOf(`
- a = Circle(at=(20, 20))
- b = Circle(at=(60, 20))
+ a = Circle(at=(25, 17))
+ b = Circle(at=(65, 17))
  Arrow(a, b)
`);
  const figure = run(before);
  const { together } = moverFor(figure, figure.objects.slice(-1), LAST).refusal({ x: 5, y: -3 });
  const drop = together && dropAt(together.moves, together.by);
  expect(drop?.figure.program.source).toBe(after);
});
