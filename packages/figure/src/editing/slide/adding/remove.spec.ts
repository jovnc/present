import { describe, expect, it } from "vitest";

import { FIGURES, run, sidesOf } from "../../../fixtures";
import type { FigureObject } from "../../../objects/object";
import { unitsAround } from "../moving/units";
import { linesJoining, removeObjects } from "./remove";

type Removal = [what: string, words: string[], diff: string];

const REMOVALS: Removal[] = [
  [
    "everything only it needed, and keeps what was placed beside it",
    ["title"],
    `
- title = Text("title").to_edge(TOP)
- note = Text("note").next_to(title, DOWN)
+ note = Text("note").move_to((50, 12.2))
  with together:
-     title.fade_in()
      note.fade_in()
`,
  ],
  [
    "its place in a list",
    ["b"],
    `
- row = [Text("a", at=(20, 20)), Text("b", at=(40, 20)), Text("c", at=(60, 20))]
+ row = [Text("a", at=(20, 20)), Text("c", at=(60, 20))]
  row.fade_in()
`,
  ],
  [
    "a bar with its number and its label",
    ["Tue"],
    `
- bars = Bars([5, 3, 8], at=(50, 44), labels=["Mon", "Tue", "Wed"])
+ bars = Bars([5, 8], at=(50, 44), labels=["Mon", "Wed"])
`,
  ],
  [
    "one of a row, and leaves the row",
    ["1"],
    `
  row = [Text(str(i), at=(20 + i * 10, 20)) for i in range(3)]
+ row[1].hide()
  row.fade_in()
`,
  ],
  [
    "two rounds of a loop",
    ["b", "c"],
    `
  for word in "abc":
      step()
      text = Text(word)
+     if word in ["b", "c"]:
+         text.hide()
      text.fade_in()
`,
  ],
  [
    "one of the things a function makes",
    ["Tea"],
    `
  def dish(name, price):
      cost = Text(price)
-     return Text(name).next_to(cost, UP)
+     text = Text(name).next_to(cost, UP)
+     if name == "Tea":
+         text.hide()
+     return text
  dish("Tea", "$1")
  dish("Rice", "$2")
`,
  ],
  [
    "one whose name also stands for other things inside a list and functions",
    ["b"],
    `
- node = Text("b")
  row = [Circle(at=(node * 9, 20)) for node in range(3)]
  def show(node):
      node.fade_in()
  def pair():
      Group(node, Text("c"))
  node = Text("a")
  pair()
`,
  ],
  [
    "circles whose loop counts how long another waits, by hiding them",
    ["1", "2"],
    `
  n = 0
  for n in range(1, 3):
-     Circle(str(n))
+     Circle(str(n)).hide()
  Box("a").fade_in(delay=n)
`,
  ],
  [
    "one whose name was a place before, and keeps what went to it",
    ["b"],
    `
  spot = (10, 20)
  a = Text("a", at=spot)
- spot = Box("b", at=(80, 20))
- a.glide_to(spot)
+ a.glide_to((80, 20))
`,
  ],
  [
    "one that a function groups by its name, by hiding it",
    ["b"],
    `
  node = Text("a")
  def pair():
      Group(node, Text("c"))
- node = Text("b")
+ node = Text("b").hide()
  pair()
`,
  ],
  [
    "one that other words are read from by its place, by hiding it",
    ["a"],
    `
- row = [Text("a", at=(20, 20)), Text("b", at=(40, 20))]
+ row = [Text("a", at=(20, 20)).hide(), Text("b", at=(40, 20))]
  note = Text(row[0].text + "!", at=(50, 40))
`,
  ],
  [
    "one that decides which way another fades, by hiding it",
    ["a"],
    `
- row = [Text("a", at=(20, 20)), Text("b", at=(40, 20))]
+ row = [Text("a", at=(20, 20)).hide(), Text("b", at=(40, 20))]
  c = Text("c")
  if row[0].text == "a":
      c.fade_in()
  else:
      c.fade_out()
`,
  ],
  [
    "one whose loop sets a number that others use, by hiding it",
    ["a"],
    `
  x = 5
- a = Text("a")
+ a = Text("a").hide()
  for x in [20, 80]:
      a.glide_to((x, 20))
  Box("b", width=x)
`,
  ],
  [
    "one that a chart's labels are read from, by hiding it",
    ["a"],
    `
- row = [Text("a", at=(20, 20)), Text("b", at=(40, 20))]
+ row = [Text("a", at=(20, 20)).hide(), Text("b", at=(40, 20))]
  Plot([3, 5], labels=[row[0].text, "c"])
`,
  ],
  [
    "what it can, and hides only what it can't",
    ["title", "1"],
    `
- title = Text("title")
  row = [Text(str(i), at=(20 + i * 10, 20)) for i in range(3)]
+ row[1].hide()
`,
  ],
];

describe("deleting", () => {
  it.each(REMOVALS)("takes away %s", (_, words, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    const picked = figure.objects.filter(({ initial }) => words.includes(initial.text));
    expect(removeObjects(figure, picked, LAST)?.program.source).toBe(after);
  });

  it.each(FIGURES)("takes away anything in %s, and nothing else", (_, source) => {
    const figure = run(source);
    const units = figure.objects.flatMap((object) => unitsAround(figure, object));
    for (const unit of new Map(units.map((each) => [idsOf(each).join(" "), each])).values()) {
      const gone = new Set(unit.flatMap(({ id, parts }) => [id, ...idsOf(parts)]));
      const removed = removeObjects(figure, unit, LAST);
      const left = removed?.objects.filter(({ look }) => !look.hidden) ?? [];
      const kept = figure.objects.filter(({ id }) => !gone.has(id));
      expect(left.map(({ shape }) => shape.kind)).toEqual(kept.map(({ shape }) => shape.kind));
    }
  });

  it("finds the lines that would be left pointing at nothing", () => {
    const figure = run(`
bars = Bars([1, 2])
a = Circle()
Arrow(a, bars[0])
Arrow(bars[1], (9, 9))
Line(a, (5, 5))
`);
    const [bars, one, , a] = figure.objects;
    const joining = (object?: FigureObject) => linesJoining(figure, object ? [object] : []);
    expect([bars, one, a].map((object) => idsOf(joining(object)))).toEqual([[4, 5], [4], [4, 6]]);
  });
});

const LAST = { step: Infinity, seconds: Infinity };

function idsOf(objects: readonly FigureObject[]): number[] {
  return objects.map(({ id }) => id);
}
