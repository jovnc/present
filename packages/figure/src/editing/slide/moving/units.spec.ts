import { describe, expect, it } from "vitest";

import { run } from "../../../fixtures";
import { unitsAround } from "./units";

const THINGS = `
a = Text("a")
b = Text("b")
c = Text("c")
`;

describe("what one click picks", () => {
  it.each([
    ["has a name", "pair = Group(a, b)"],
    ["has a name and animates", "pair = Group(a, b).fade_in()"],
    ["is in a list", "pairs = [Group(a, b)]"],
    ["is added to a list", "pairs = []\npairs.append(Group(a, b))"],
    ["is in a dictionary", 'pairs = {"first": Group(a, b)}'],
    ["is what a function returns", "def pair():\n    return Group(a, b)\npair()"],
    ["places its things", "Group(a, b).next_to(c, DOWN).fade_in()"],
    ["is also cleared with the rest", "pair = Group(a, b)\nGroup(pair, c).fade_out()"],
  ])("picks a group that %s", (_, grouping) => {
    expect(pickedIn(THINGS + grouping)).toEqual(["a", "b"]);
  });

  it.each([
    ["by itself", "Group(a, b).fade_out()"],
    ["at once with others", "with together:\n    Group(a, b).hide()\n    c.pulse()"],
    ["in a function", "def clear(old):\n    Group(old).fade_out()\nclear([a, b])"],
    ["by handing it to a function", "def clear(old):\n    old.fade_out()\nclear(Group(a, b))"],
    ["over several lines", "(\n    Group(a, b)\n    .fade_out()\n)"],
    ["in a list made for it", "[Group(a, b), c].fade_out(lag=0.1)"],
  ])("leaves out a group made only to animate %s", (_, grouping) => {
    expect(pickedIn(THINGS + grouping)).toEqual(["a"]);
  });
});

function pickedIn(source: string): string[] {
  const figure = run(source);
  const [first] = figure.objects;
  const [widest] = first ? unitsAround(figure, first) : [];
  return (widest ?? []).map(({ initial }) => initial.text);
}
