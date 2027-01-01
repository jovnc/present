import { expect, it } from "vitest";

import { run } from "../../../fixtures";
import { animateObjects, animationsFor } from "./animations";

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
