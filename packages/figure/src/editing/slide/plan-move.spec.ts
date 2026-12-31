import { describe, expect, it } from "vitest";

import { frameAt } from "../../animation/frame";
import { FIGURES, run, SAMPLE, sidesOf } from "../../fixtures";
import { wholeOf } from "../../language/moving";
import { isJoined } from "../../objects/lines";
import type { FigureObject, Moment, Placement } from "../../objects/object";
import type { Point } from "../../objects/slide";
import type { Figure } from "../../run";
import { dropAt, type Move, snapBy } from "./drops";
import { type MovePlan, MoveRefusal, planMoves } from "./plan-move";
import { unitsAround } from "./units";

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

const DROPS: Point[] = [
  { x: 6, y: 4 },
  { x: -3.3, y: 1.2 },
];

describe("dragging an object", { timeout: 20_000 }, () => {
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

  it.each(FIGURES)("lands where it is dropped and changes nothing else in %s", (_, source) => {
    expect(faultsIn(run(source), false)).toEqual([]);
  });

  it.each(FIGURES)("lands where it is dropped when moved by itself in %s", (_, source) => {
    expect(faultsIn(run(source), true)).toEqual([]);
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

function faultsIn(figure: Figure, alone: boolean): string[] {
  const looks = looksOf(figure);
  return placementsIn(figure).flatMap(({ object, moment, against }) => {
    const name = `${object.shape.kind} "${object.look.text}" in step ${moment.step}`;
    const plan = planMoves(figure, rowed(figure, object, alone), moment, alone);
    if (!plan.ok) return alone ? [] : [`${name}: ${plan.reason}`];
    return DROPS.flatMap((by) =>
      faultsOf(figure, plan.moves, { object, moment, against }, by, looks).map(
        (fault) => `${name} by ${by.x}, ${by.y}: ${fault}`,
      ),
    );
  });
}

function rowed(figure: Figure, object: FigureObject, alone: boolean): readonly FigureObject[] {
  return alone ? [object] : (unitsAround(figure, object)[0] ?? []);
}

type Placed = { object: FigureObject; moment: Moment; against: FigureObject | null };

function placementsIn(figure: Figure): Placed[] {
  const seen = new Set<Placement>();
  return [...figure.stepLengths.keys()].flatMap((step) => {
    const moment = { step, seconds: Infinity };
    return frameAt(figure, moment).flatMap(({ object, visible, look }) => {
      const placement = object.placements.findLast((each) => each.step <= step);
      if (!placement || seen.has(placement) || !visible || look.opacity === 0) return [];
      seen.add(placement);
      return [{ object, moment, against: placement.against }];
    });
  });
}

function faultsOf(
  figure: Figure,
  planned: readonly Move[],
  { object: dragged, moment, against }: Placed,
  exactly: Point,
  looks: string,
): string[] {
  const [first] = planned;
  const by = first ? snapBy(first, exactly) : exactly;
  const drop = dropAt(planned, by);
  if (!drop) return ["is refused"];

  const after = run(drop.figure.program.source);
  const moves = new Set(planned.flatMap((move) => [...move.moves]));
  const places = placesAt(after, moment);
  const shifts = placesAt(figure, moment).map(({ object, axis, at }, index) => ({
    object,
    axis,
    by: (places[index]?.at ?? Number.NaN) - at,
  }));
  const mine = shifts.filter(({ object }) => object === dragged);
  const own = new Map(mine.map((shift) => [shift.axis, shift.by]));
  const moved = shifts.filter((shift) => !isNear(shift.by, 0));
  const faults = {
    "lands elsewhere": mine.some((shift) => !isNear(shift.by, by[shift.axis])),
    "moves things unevenly": moved.some((shift) => !isNear(shift.by, own.get(shift.axis) ?? 0)),
    "moves more than it says": moved.some(({ object }) => !moves.has(object.id)),
    "moves what it sits against": moved.some(({ object }) => wholeOf(object) === against),
    "changes a look or a time": looksOf(after) !== looks,
  };
  return Object.entries(faults).flatMap(([fault, isFound]) => (isFound ? [fault] : []));
}

function placesAt(figure: Figure, moment: Moment) {
  return frameAt(figure, moment).flatMap(({ object, box, line }) => {
    const { shape } = object;
    const follows = "start" in shape && isJoined(shape);
    const points = follows ? [] : (line?.ends ?? [box]);
    return points.flatMap(({ x, y }) => [
      { object, axis: "x" as const, at: x },
      { object, axis: "y" as const, at: y },
    ]);
  });
}

function looksOf(figure: Figure): string {
  const { stepLengths } = figure;
  const frames = stepLengths.flatMap((length, step) =>
    [length / 2, length].map((seconds) =>
      frameAt(figure, { step, seconds }).map(({ visible, look, blends, pulse, box, line }) => ({
        visible,
        look: { ...look, x: 0, y: 0 },
        blends,
        pulse,
        size: line ? null : [box.width, box.height],
      })),
    ),
  );
  return JSON.stringify({ stepLengths, frames });
}

function isNear(one: number, other: number, within = 0): boolean {
  return Math.abs(one - other) <= within + 1e-6;
}
