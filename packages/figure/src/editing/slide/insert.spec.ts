import { describe, expect, it } from "vitest";

import { ObjectKind } from "../../figure/shape";
import { run, sidesOf } from "../../fixtures";
import { addObject } from "./insert";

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

describe("picking from the library", () => {
  it.each(OBJECTS)("puts an object %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(withObject(before, step)).toBe(after);
  });

  it("starts an empty file with the object", () => {
    expect(withObject("", 0)).toBe("circle = Circle(at=(50, 28))\n");
  });
});

function withObject(source: string, step: number): string | null {
  const circle = { kind: ObjectKind.Circle } as const;
  return addObject(run(source), circle, step)?.figure.program.source ?? null;
}
