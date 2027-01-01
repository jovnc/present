import { expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import { ObjectKind } from "../../../objects/shape";
import { joinEnd, joinObjects } from "./lines";

it("joins things one after another, in the order they are given", () => {
  const { before, after } = sidesOf(`
  a = Box("a", at=(20, 20))
- Box("b", at=(50, 20))
+ box = Box("b", at=(50, 20))
  row = [Box("c", at=(80, 20))]
+ arrow = Arrow(row[0], a)
+ arrow2 = Arrow(a, box)
  a.pulse()
`);
  const figure = run(before);
  const picked = ["c", "a", "b"].flatMap((text) =>
    figure.objects.filter(({ initial }) => initial.text === text),
  );
  const joined = joinObjects(figure, ObjectKind.Arrow, picked, 0);
  expect(joined?.figure.program.source).toBe(after);
});

it("starts a line at a thing and leaves the end where nothing is", () => {
  const { before, after } = sidesOf(`
- Box("a", at=(20, 20))
+ box = Box("a", at=(20, 20))
+ arrow = Arrow(box, (60, 30))
`);
  const figure = run(before);
  const joined = joinObjects(figure, ObjectKind.Arrow, [...figure.objects, { x: 60, y: 30 }], 0);
  expect(joined?.figure.program.source).toBe(after);
});

it.each([
  ["a = Circle(at=(20, 20))\nArrow((1, 1), (9, 9))", 0, 1],
  ["Arrow((1, 1), (9, 9))\na = Circle(at=(20, 20))", 1, 0],
  ["a = Circle(at=(20, 20))\na = Circle(at=(70, 20))\nArrow((1, 1), (9, 9))", 0, 2],
])("joins an end to the thing it is dropped on, or to nothing: %s", (source, onto, from) => {
  const figure = run(source);
  const [target, line] = [figure.objects[onto], figure.objects[from]];
  const joined = target && line && joinEnd(figure, line, 1, target);
  const shape = joined?.figure.objects[joined.id]?.shape;
  const end = shape && "end" in shape && "initial" in shape.end ? shape.end.initial.x : null;
  expect(end).toBe(source.includes("70") ? null : 20);
});
