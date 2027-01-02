import { describe, expect, it } from "vitest";

import { run } from "../../fixtures";
import { Color } from "../../objects/slide";
import { changePlay, playSettings, replacePlay } from "./play-settings";
import { type ChangedPlay, playNear, playsOf, tracksOf } from "./plays";
import { retimer } from "./retime";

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
    expect(tracksOf(figure, 1).map(({ objects, seen }) => [objects.length, seen])).toEqual([
      [2, [{ from: { step: 0, seconds: 0 }, to: null }]],
      [1, [{ from: { step: 1, seconds: 0 }, to: { step: 2, seconds: 0.6 } }]],
    ]);
  });
});

describe("changing an animation", () => {
  const source = "a = Circle()\na.fade_in(1)\na.recolor(RED, delay=0.5)\n";
  const figure = run(source);
  const [entrance, colour] = playsOf(figure);

  it("swaps its kind and keeps its times", () => {
    const changed = entrance && replacePlay(figure, entrance, "grow", "");
    expect(changed?.figure.program.source).toBe(source.replace("fade_in(1)", "grow(duration=1)"));
  });

  it("reads and writes its settings", () => {
    expect(colour && playSettings(figure, colour)).toEqual([{ name: "color", value: "RED" }]);
    const changed = colour && changePlay(figure, colour, "color", Color.Green);
    expect(changed?.figure.program.source).toBe(source.replace("RED", "GREEN"));
  });

  it("keeps hold of the right one when two play at once", () => {
    const inTurn = run("a = Circle()\na.pulse(color=RED)\na.pulse(BLUE)\n");
    const [, blue] = playsOf(inTurn);
    const moved = blue && retimer(inTurn, blue)({ step: 0, start: 0, end: 0.6 });
    const picked = moved && playNear(moved.figure, moved.play);
    const green = moved && changePlay(moved.figure, moved.play, "color", Color.Green);
    expect(moved && picked && textOf({ ...moved, play: picked })).toBe("a.pulse(BLUE)");
    expect(green && textOf(green)).toBe("a.pulse(GREEN)");
  });
});

function textOf({ figure: { program }, play: { source } }: ChangedPlay): string {
  return program.source.slice(source.from, source.to);
}
