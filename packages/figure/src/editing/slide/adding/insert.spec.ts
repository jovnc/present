import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import type { AnimationName } from "../../../language/animations";
import { ObjectKind } from "../../../objects/shape";
import { targetsFor } from "../../program/names";
import { addAnimation, addObject, addObjects, addStep, settingsFor } from "./insert";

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
  [
    "in the corner it covers least, on a full slide",
    0,
    `
  a = Box(at=(50, 24), width=100, height=48)
  b = Box(at=(60, 52), width=80, height=8)
+ circle = Circle(at=(10, 50))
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
+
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
+
+     if i == 0:
+         step()
      step()
`,
  ],
  [
    "after this one's camera move",
    1,
    `
  a = WebPage("a.html")
  step()
  a.zoom_to(BOTTOM)
+
+ step()
  step()
  a.zoom_to(TOP)
`,
  ],
  [
    "after an empty one",
    1,
    `
  a = Text("a")

  step()

+ step()
+
  step()
  a.pulse()
`,
  ],
  [
    "above one that the same line starts",
    0,
    `
  a = Text("a")
+
+ step()
  for i in range(2):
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

  it("puts several objects beside each other, each under its own name", () => {
    const circle = { kind: ObjectKind.Circle } as const;
    const added = addObjects(run("circle = 1\n"), [circle, circle], 0, { x: 20, y: 10 });
    expect(added?.figure.program.source).toBe(
      "circle2 = Circle(at=(20, 10))\ncircle3 = Circle(at=(23, 13))\ncircle = 1\n",
    );
  });

  it.each([{ x: 95, y: 54 }, undefined])("keeps 30 apart on the slide from %o", (at) => {
    const circles = Array.from({ length: 30 }, () => ({ kind: ObjectKind.Circle }) as const);
    const heights = addObjects(run(""), circles, 0, at)?.figure.objects.map(({ look }) => look.y);
    expect(new Set(heights).size).toBe(30);
    expect(Math.max(...(heights ?? []))).toBeLessThanOrEqual(56.25);
  });

  it.each(ANIMATIONS)("puts an animation %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(withAnimation(before, "a", "recolor", step)).toBe(after);
  });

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
