import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import type { AnimationName } from "../../language/animations";
import { ObjectKind } from "../../objects/shape";
import { targetsFor } from "../program/names";
import { animateObjects, animationsFor } from "./animations";
import { addAnimation, addObject, addStep, settingsFor } from "./insert";

type Pick = [where: string, step: number, diff: string];

const OBJECTS: Pick[] = [
  [
    "after the last one on screen",
    0,
    `
  a = Text("a")
+ circle = Circle(at=(60, 28))
  a.fade_in()
  step()
  b = Text("b")
`,
  ],
  [
    "under a name nothing else has",
    1,
    `
  circle = Circle()
  step()
  circle2 = [Text(name) for name in "ab"]
+ circle3 = Circle(at=(50, 40))
`,
  ],
  [
    "first when nothing is on screen yet",
    0,
    `
+ circle = Circle(at=(50, 28))
  step()
  a = Text("a")
`,
  ],
];

const ANIMATIONS: Pick[] = [
  [
    "at the end of the step on screen",
    0,
    `
  a = Text("a")
  with together:
      a.fade_in()
+ a.recolor(GREEN)

  step()
  a.pulse()
`,
  ],
  [
    "on an object that is also a key",
    0,
    `
  a = Circle()
  words = {a: "one", (a, 1): "two"}
+ a.recolor(GREEN)
`,
  ],
  [
    "only in the round of the loop on screen",
    1,
    `
  a = Text("a")
  for i in range(3):
      step()
      if i > 0:
          a.pulse()
+     if i == 0:
+         a.recolor(GREEN)
`,
  ],
  [
    "inside the function that starts the step",
    1,
    `
  a = Text("a")
  def show(object):
      step()
      object.pulse()
+     a.recolor(GREEN)
      step()
      object.fade_out()
  show(a)
`,
  ],
  [
    "before the break that ends the step",
    1,
    `
  a = Text("a")
  while True:
      step()
      a.pulse()
+     a.recolor(GREEN)
      break
`,
  ],
  [
    "after a loop that the step breaks out of",
    2,
    `
  a = Text("a")
  for i in range(3):
      step()
      if i == 1:
          break
      a.pulse()
+ a.recolor(GREEN)
`,
  ],
  [
    "after a function that starts a step is defined, not in front of it",
    0,
    `
  def next():
      step()
  a = Text("a")
+ a.recolor(GREEN)
  next()
`,
  ],
  [
    "after the first of two calls that each start a step",
    1,
    `
  a = Text("a")
  def next():
      step()
      a.pulse()
  next()
+ a.recolor(GREEN)
  next()
`,
  ],
  [
    "without splitting a loop written on one line",
    1,
    `
  a = Text("a")
  step()
+ a.recolor(GREEN)
  for i in range(2): step()
`,
  ],
  [
    "while the name still means what is on screen",
    0,
    `
  a = Text("first")
+ a.recolor(GREEN)
  step()
  a = Text("second")
`,
  ],
];

const STEPS: Pick[] = [
  [
    "after what plays in the one on screen",
    1,
    `
  a = Text("a")
  step()
  a.pulse()
+ step()
  step()
`,
  ],
  [
    "in one round of a loop, not in every round",
    2,
    `
  for i in range(3):
      step()
+     if i == 1:
+         step()
`,
  ],
  [
    "without emptying the one on screen into it",
    0,
    `
  for i in range(3):
      Text(str(i))
+     if i == 0:
+         step()
      step()
`,
  ],
];

const SHADOWED = `
a = Text("a")
b = Text("b")
def show(a):
    step()
    a.pulse()
    step()
show(b)
`;

describe("picking from the library", () => {
  it.each(OBJECTS)("puts an object %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(withObject(before, step)).toBe(after);
  });

  it("starts an empty file with the object", () => {
    expect(withObject("", 0)).toBe("circle = Circle(at=(50, 28))\n");
  });

  it.each(ANIMATIONS)("puts an animation %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(withAnimation(before, "a", "recolor", step)).toBe(after);
  });

  it("writes how long an animation lasts only when it isn't the usual time", () => {
    const figure = run("a = Circle()");
    const [usual, longer] = [0.6, 1.5].map((duration) =>
      animateObjects(figure, figure.objects, "recolor", 0, "", duration),
    );
    expect(usual?.figure.program.source).toContain("a.recolor(GREEN)");
    expect(longer?.figure.program.source).toContain("a.recolor(GREEN, duration=1.5)");
  });

  it.each(['Code("x = 1")', "Bars([1, 2])", "Circle()"])(
    "adds every animation offered on %s",
    (made) => {
      const figure = run(`a = ${made}`);
      const picked = figure.objects.slice(0, 1);
      const refused = animationsFor(figure, picked, 0).filter(
        (name) => !animateObjects(figure, picked, name, 0, "new"),
      );
      expect(refused).toEqual([]);
    },
  );

  it.each(STEPS)("puts a new step %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(addStep(run(before), step)?.figure.program.source).toBe(after);
  });

  it("adds nothing that would break the code or animate something else", () => {
    expect(withAnimation("bars = Bars([1])", "bars", "swap", 0)).toBeNull();
    expect(withAnimation(SHADOWED, "a", "recolor", 1)).toBeNull();
  });
});

function withObject(source: string, step: number): string | null {
  const circle = { kind: ObjectKind.Circle } as const;
  return addObject(run(source), circle, step)?.figure.program.source ?? null;
}

function withAnimation(
  source: string,
  path: string,
  name: AnimationName,
  step: number,
): string | null {
  const figure = run(source);
  const targets = figure.objects.flatMap(targetsFor(figure, step)).flat();
  const target = targets.find((each) => each.path === path);
  if (!target) throw new Error(`Nothing is called ${path}`);
  const settings = settingsFor(figure, name, step, target.objects, "");
  return addAnimation(figure, name, step, [target], () => settings)?.figure.program.source ?? null;
}
