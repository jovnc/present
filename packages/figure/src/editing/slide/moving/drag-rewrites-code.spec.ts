import { describe, expect, it } from "vitest";

import { run, SAMPLE, sidesOf } from "../../../fixtures";
import { rowed } from "../../../fixtures/drag-faults";
import { dropAt } from "./drops";
import { type MovePlan, MoveRefusal, planMoves } from "./plan-move";

type Rewrite = [
  what: string,
  named: string,
  step: number,
  alone: boolean,
  was: string,
  becomes: string,
];

const REWRITES: Rewrite[] = [
  ["the title", "Bubble sort", 0, false, "to_edge(TOP)", "to_edge(TOP).shift(6, 4)"],
  ["a label and its row", "2", 1, false, "(26 + i * 12, 49)", "(32 + i * 12, 53)"],
  ["a label by itself", "2", 1, true, "in range(5)]\n", "in range(5)]\nlabels[2].shift(6, 4)\n"],
  ["a bar and its chart", "Bar", 1, false, "at=(50, 44)", "at=(56, 48)"],
  ["an arrow, both ends", "Arrow", 1, false, "(22, 53), to=(34, 53)", "(28, 57), to=(40, 57)"],
  ["an arrow that glided", "Arrow", 2, false, "[i], DOWN)", "[i], DOWN, shift=(6, 4))"],
];

type Placing = [what: string, named: string, step: number, alone: boolean, diff: string];

const PLACINGS: Placing[] = [
  [
    "a circle with nothing in its brackets",
    "Circle",
    0,
    false,
    `
- circle = Circle()
+ circle = Circle(at=(56, 32))
`,
  ],
  [
    "a text with a comma to spare",
    "a",
    0,
    false,
    `
- a = Text("a", size=5,)
+ a = Text("a", size=5, at=(56, 32))
`,
  ],
  [
    "a text with a # in its words",
    "Fix (#12)",
    0,
    false,
    `
- a = Text("Fix (#12)")
+ a = Text("Fix (#12)", at=(56, 32))
`,
  ],
  [
    "a box, with a label on the arrow that joins it",
    "Box",
    0,
    false,
    `
- a = Box(at=(20, 30))
+ a = Box(at=(26, 34))
  b = Circle(at=(60, 30))
  arrow = Arrow(a, b)
  Text("label").next_to(arrow, UP)
`,
  ],
  [
    "something placed again in a later step",
    "pointer",
    1,
    false,
    `
  box = Box()
  pointer = Text("pointer").next_to(box, UP)
  step()
- pointer.next_to(box, DOWN)
+ pointer.next_to(box, DOWN).shift(6, 4)
`,
  ],
  [
    "one of two things that share a number",
    "a",
    0,
    false,
    `
  y = 20
  a = Text("a", at=(20, y))
+ a.shift(6, 4)
  b = Text("b", at=(60, y))
`,
  ],
  [
    "a group from a step before all of it is there",
    "a",
    0,
    false,
    `
- a = Text("a", at=(20, 20))
+ a = Text("a", at=(26, 24))
  step()
- b = Text("b", at=(60, 20))
+ b = Text("b", at=(66, 24))
  group = Group(a, b)
`,
  ],
  [
    "one of the things a loop makes, by itself",
    "b",
    0,
    true,
    `
  for word in "abc":
-     Text(word)
+     text = Text(word)
+     if word == "b":
+         text.shift(6, 4)
`,
  ],
  [
    "one of a row by itself, when a loop brings it in",
    "0",
    1,
    true,
    `
  row = [Box(str(i), at=(20 + i * 20, 20)) for i in range(3)]
+ row[0].shift(6, 4)
  for box in row:
      step()
      box.fade_in()
`,
  ],
  [
    "the last of a row by itself, when a loop still names it",
    "2",
    0,
    true,
    `
  row = [Box(str(i), at=(20 + i * 20, 20)) for i in range(3)]
+ row[2].shift(6, 4)
  for box in row:
      box.pulse()
`,
  ],
  [
    "a title by itself, with a note below it",
    "title",
    0,
    true,
    `
  title = Text("title").to_edge(TOP)
  note = Text("note").next_to(title)
+ title.shift(6, 4)
`,
  ],
];

describe("dragging an object", () => {
  it.each(REWRITES)("rewrites only what places %s", (_, named, step, alone, was, becomes) => {
    expect(droppedIn(SAMPLE, named, step, alone)).toBe(SAMPLE.replace(was, becomes));
  });

  it.each(PLACINGS)("rewrites only what places %s", (_, named, step, alone, diff) => {
    const { before, after } = sidesOf(diff);
    expect(droppedIn(before, named, step, alone)).toBe(after);
  });

  it("outlines what else moves in other steps, but not what follows along", () => {
    const source = `
a = Text("a")
b = Text("b")
arrow = Arrow(at=(0, 0), to=(9, 9))
for each in [a, b]:
    step()
    each.glide_to((50, 40))
step()
arrow.glide_to(b)
`;
    const plan = planFor(source, "a", 1, false);
    expect(plan.ok && plan.moves.map(({ moves }) => [...moves])).toEqual([[0, 1]]);
  });

  it("refuses what has no place, or no name, of its own", () => {
    const joined = "a = Circle(at=(20, 20))\nb = Circle(at=(60, 20))\nArrow(a, b)";
    const swapped = "row = [Text('a'), Text('b', at=(9, 9))]\nstep()\nrow.swap(0, 1)";
    const unnamed = "Text('a').next_to(Text('b', at=(9, 9)))";
    expect(planFor(joined, "Arrow", 0, false)).toMatchObject({ reason: MoveRefusal.FollowsOthers });
    expect(planFor(swapped, "a", 1, true)).toMatchObject({ reason: MoveRefusal.ChangesMore });
    expect(planFor(unnamed, "b", 0, true)).toMatchObject({ reason: MoveRefusal.NotAlone });
  });
});

function planFor(source: string, named: string, step: number, alone: boolean): MovePlan {
  const figure = run(source);
  const object = figure.objects.find(({ shape, look }) => [shape.kind, look.text].includes(named));
  if (!object) throw new Error(`Nothing is called ${named}`);
  return planMoves(figure, rowed(figure, object, alone), { step, seconds: Infinity }, alone);
}

function droppedIn(source: string, named: string, step: number, alone: boolean) {
  const plan = planFor(source, named, step, alone);
  const drop = plan.ok ? dropAt(plan.moves, { x: 6, y: 4 }) : null;
  return drop?.figure.program.source;
}
