import { describe, expect, it } from "vitest";

import { run } from "../fixtures";
import { frameAt, seenIn } from "./frame";

describe("playing a figure", () => {
  it.each([
    ["one after another", "a.fade_in()\nb.fade_in()", [0, 0.6], [1.2]],
    ["at once in `together`", "with together:\n    a.draw()\n    b.draw()", [0, 0], [0.6]],
    ["in a group, a lag apart", "[a, b].fade_in(lag=0.2)", [0, 0.2], [0.8]],
    ["around waits", "a.fade_in()\nwait(2)\nb.fade_in()\nwait(1)", [0, 2.6], [4.2]],
    ["in the next step", "a.fade_in()\nstep()\nb.fade_in()", [0, 0], [0.6, 0.6]],
  ])("plays animations %s", (_, animations, starts, stepLengths) => {
    const figure = run(`a = Text("a")\nb = Text("b")\n${animations}`);
    expect(figure.objects.map(({ clips }) => clips[0]?.seconds)).toEqual(starts);
    expect(figure.stepLengths).toEqual(stepLengths);
  });

  it("shows an object once it is made, or once an animation brings it in", () => {
    const figure = run(`
Text("title")
note = Text("note")
step()
Text("made later")
wait(1)
note.fade_in()
step()
note.hide()
`);
    const shown = (step: number, seconds: number) =>
      frameAt(figure, { step, seconds }).flatMap(({ visible, look }) => (visible ? look.text : []));
    expect(shown(0, 0)).toEqual(["title"]);
    expect(shown(1, 0.9)).toEqual(["title", "made later"]);
    expect(shown(1, 1)).toEqual(["title", "note", "made later"]);
    expect(shown(2, 0)).toEqual(["title", "made later"]);
  });

  it.each(["bars.fade_in()", "bars.fade_in(lag=0.1)", "bars[0].fade_in()"])(
    "brings a bar back with %s",
    (comesBack) => {
      const figure = run(`bars = Bars([3, 1])\nbars.fade_out()\n${comesBack}`);
      const [, bar] = frameAt(figure, { step: 0, seconds: Infinity });
      expect(bar).toMatchObject({ visible: true, look: { opacity: 1 } });
    },
  );

  it.each([
    ["bars = Bars([3, 1])", "bars.fade_out()", []],
    ["bars = Bars([3, 1])", "bars[0].fade_out()", ["Bars", "Bar"]],
    ["grid = Table([[1, 2]])", "grid.fade_out()", []],
    ["grid = Table([[1, 2]])", "grid[0].fade_out()", []],
    ["grid = Table([[1], [2]])", "grid[0].fade_out()", ["Table", "Cell"]],
  ])("after `%s` and `%s`, shows %j", (made, fades, kinds) => {
    const frame = frameAt(run(`${made}\n${fades}`), { step: 0, seconds: Infinity });
    expect(seenIn(frame).map(({ object }) => object.shape.kind)).toEqual(kinds);
  });

  it.each([
    ["stops highlighting a line that is gone", "a", null],
    ["keeps highlighting a line that is still there", "a\\nB", { first: 2, last: 2 }],
  ])("%s when the code changes", (_, code, lines) => {
    const figure = run(`code = Code("a\\nb")\ncode.highlight(2)\ncode.change_to("${code}")`);
    expect(frameAt(figure, { step: 0, seconds: Infinity })[0]?.look.lines).toEqual(lines);
  });

  it("is halfway through a glide at half time", () => {
    const figure = run("Circle(at=(10, 10)).glide_to((50, 30), duration=2)");
    expect([0, 1, 2].map((seconds) => placesAt(figure, seconds))).toEqual([
      [[10, 10]],
      [[30, 20]],
      [[50, 30]],
    ]);
  });

  it("carries on from wherever an unfinished move has got to", () => {
    const figure = run(`
dot = Circle(at=(10, 10))
with together:
    dot.glide_to((50, 10), duration=2)
    dot.glide_to((50, 50), duration=2, delay=1)
`);
    expect([1, 2, 3].flatMap((seconds) => placesAt(figure, seconds))).toEqual([
      [30, 10],
      [40, 30],
      [50, 50],
    ]);
  });

  it("starts a change from what is on the slide, not from one still to come", () => {
    const figure = run(`
note = Text("a")
with together:
    note.recolor(RED, delay=1)
    note.recolor(BLUE)
    note.change_to("b", delay=1)
    note.change_to("c")
    note.change_to("d", delay=0.2)
`);
    const blendsAt = (seconds: number) => frameAt(figure, { step: 0, seconds })[0]?.blends;
    expect(blendsAt(0)).toMatchObject({
      color: { from: "INK", to: "BLUE" },
      text: { from: "a", to: "c" },
    });
    expect(blendsAt(0.2)).toMatchObject({ text: { from: "a", to: "d" } });
  });

  it.each([
    ["beside a much smaller one", 40, [25.6, 37.4]],
    ["over a smaller one", 27, [25.6, 25.617]],
  ])("keeps an arrow out of a large shape %s", (_, x, ends) => {
    const figure = run(`
large = Circle(at=(10, 10), radius=15)
small = Circle(at=(${x}, 10), radius=2)
Arrow(large, small)
`);
    const arrow = frameAt(figure, { step: 0, seconds: 0 })[2];
    expect(arrow?.line?.ends.map((end) => Number(end.x.toFixed(3)))).toEqual(ends);
    expect(arrow?.box.width).toBeCloseTo(Math.abs(Number(ends[1]) - Number(ends[0])), 3);
  });

  it("keeps an arrow between the things it joins, and as faint as they are", () => {
    const figure = run(`
a = Circle(at=(10, 10), radius=5)
b = Circle(at=(50, 10), radius=5)
Arrow(a, b)
with together:
    b.glide_to((90, 10), duration=2)
    b.fade_out(duration=2)
`);
    const [start, middle] = [0, 1].map((seconds) => frameAt(figure, { step: 0, seconds })[2]);
    expect(start).toMatchObject({ look: { opacity: 1 }, line: { ends: [{ y: 10 }, { y: 10 }] } });
    expect(middle?.look.opacity).toBe(0.5);
  });

  it("swaps two bars on the slide and in the code", () => {
    const figure = run(`
bars = Bars([3, 1, 2], at=(50, 40), width=30)
bars.swap(0, 2, duration=2)
[bars[0], bars[1]].swap(0, 1)
values = [bar.value for bar in bars]
`);
    const across = (seconds: number) =>
      placesAt(figure, seconds).flatMap(([x], id) => (id === 0 ? [] : [x]));
    expect([0, 1, 2].map(across)).toEqual([
      [40, 50, 60],
      [50, 50, 50],
      [60, 50, 40],
    ]);
    expect(figure.names.get("values")).toEqual([1n, 2n, 3n]);
  });

  it.each([
    ["Circle().next_to(box, RIGHT)", [[67, 30]]],
    ["Circle().next_to(box, LEFT)", [[33, 30]]],
    ["Circle().next_to(box, UP)", [[50, 18]]],
    ["Circle().next_to(box)", [[50, 42]]],
    [
      "[Circle(at=(0, 0)), Circle(at=(20, 0))].next_to(box)",
      [
        [40, 42],
        [60, 42],
      ],
    ],
    ["Circle().to_edge(TOP)", [[50, 8]]],
    ["Circle().to_edge(BOTTOM)", [[50, 48.25]]],
    ["Circle().to_edge(LEFT)", [[8, 28]]],
    ["Circle().to_edge(RIGHT)", [[92, 28]]],
    ["Text('abcd').to_edge(LEFT)", [[7, 28]]],
  ])("places %s", (placed, places) => {
    const figure = run(`box = Box(at=(50, 30), width=20, height=10)\n${placed}`);
    expect(placesAt(figure, 0).slice(1)).toEqual(places);
  });
});

function placesAt(figure: ReturnType<typeof run>, seconds: number): number[][] {
  return frameAt(figure, { step: 0, seconds }).map(({ box: { x, y } }) => [x, y]);
}

it.each([
  ["beside a turned box", "Box(width=4).next_to(a, RIGHT)", 29],
  [
    "beside a turned circle",
    "c = Circle(at=(20, 28), rotation=45)\nBox(width=4).next_to(c, RIGHT)",
    29,
  ],
  [
    "beside a turned pill",
    "p = Pill(at=(20, 28), width=20, height=20, rotation=45)\nBox(width=4).next_to(p, RIGHT)",
    34,
  ],
  ["at the edge of a turned box", "Arrow((60, 28), a)", 25.6],
  ["about the middle of turned words", 'Text("abcd", at=(20, 28), align=LEFT, rotation=90)', 24],
])("puts a thing %s", (_, made, x) => {
  const figure = run(`a = Box(at=(20, 28), width=20, height=10, rotation=90)\n${made}`);
  const { box, line } = frameAt(figure, { step: 0, seconds: 0 }).at(-1) ?? {};
  expect(line?.ends[1].x ?? box?.x).toBeCloseTo(x, 2);
});
