import { describe, expect, it } from "vitest";

import { run } from "../../fixtures";
import { playsOf, tracksOf } from "./plays";

describe("what plays when", () => {
  it("joins a loop's rounds only while they follow on from each other", () => {
    const figure = run(`
a = Circle()
b = Box()
for i in range(4):
    a.glide_to((20 + i * 10, 20))
    if i == 1:
        b.pulse()
`);
    expect(playsOf(figure).map(({ name, count }) => [name, count])).toEqual([
      ["glide_to", 2],
      ["pulse", 1],
      ["glide_to", 2],
    ]);
  });

  it("gives a row to each thing or group, with when it is on screen", () => {
    const figure = run(`
a = Circle()
b = Box()
pair = Group(a, b)
step()
c = Text("c").fade_in()
step()
c.fade_out()
`);
    expect(tracksOf(figure).map(({ objects, seen }) => [objects.length, seen])).toEqual([
      [2, [{ from: { step: 0, seconds: 0 }, to: null }]],
      [1, [{ from: { step: 1, seconds: 0 }, to: { step: 2, seconds: 0.6 } }]],
    ]);
  });
});
