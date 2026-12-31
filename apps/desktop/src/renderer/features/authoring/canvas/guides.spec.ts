import { frameAt, planMoves, type Point, runFigure } from "@present/figure";
import { describe, expect, it } from "vitest";

import { type Guide, snapMove, snapResize } from "./guides";

const SOURCE = `small = Box(at=(30, 40), width=10)
wide = Box(at=(60, 20), width=29)
`;
const ROW = `moved = Box(at=(10, 30), width=6)
one = Box(at=(40, 30), width=10)
other = Box(at=(60, 30), width=10)
`;
const WORDS = `moved = Text("a", at=(10, 30), size=4)
one = Box(at=(40, 30), width=10)
`;
const ROUND = `moved = Circle(at=(10, 30), radius=3)
one = Box(at=(40, 30), width=10, height=10)
`;
const START = { step: 0, seconds: 0 };

function drawn(source: string) {
  const result = runFigure(source, (text, size) => text.length * size);
  if (!result.ok) throw new Error(result.error.code);
  const { figure } = result;
  return { figure, frame: frameAt(figure, START), moving: figure.objects.slice(0, 1) };
}

function dragged(source: string, x: number, isSnapping = true) {
  const { figure, frame, moving } = drawn(source);
  const plan = planMoves(figure, moving, START);
  if (!plan.ok) throw new Error(plan.reason);
  const ids = moving.map(({ id }) => id);
  const snapped = snapMove(frame, ids, plan.moves, { x, y: 0 }, isSnapping);
  return { x: snapped.by.x, lines: snapped.guides.map(lineOf) };
}

function stretched(source: string, pointer: Point) {
  const { frame, moving } = drawn(source);
  const [object] = moving;
  if (!object) throw new Error("There is nothing to stretch");
  const { to, guides } = snapResize(frame, object, { x: 1, y: 1 }, pointer);
  const lines = guides.map((guide) => (guide.axis === "x" ? lineOf(guide) : spanOf(guide)));
  return { x: to.x, lines };
}

function lineOf(guide: Guide) {
  return guide.axis === "x" ? `x ${guide.at}` : `y ${guide.at} ${spanOf(guide)}`;
}

function spanOf({ from, to }: Guide) {
  return `from ${from} to ${to}`;
}

describe("snapping while dragging", () => {
  it.each([
    ["middles, even when an edge is nearer", SOURCE, 20.3, 20, ["x 50"]],
    ["middles with middles", SOURCE, 29.6, 30, ["x 60"]],
    ["edges with edges", SOURCE, 10.3, 10.5, ["x 45.5"]],
    ["an even gap past two things", ROW, 68.3, 68, ["y 30 from 45 to 55", "y 30 from 65 to 75"]],
  ])("lines up %s", (_, source, by, x, lines) => {
    expect(dragged(source, by)).toEqual({ x, lines });
  });

  it("never lines up an edge with a middle", () => {
    expect(dragged(SOURCE, 24.8).lines).toEqual([]);
  });

  it("leaves things alone when snapping is off", () => {
    expect(dragged(SOURCE, 20.3, false)).toEqual({ x: 20.3, lines: [] });
  });
});

describe("snapping while resizing", () => {
  it.each([
    ["the edge of another thing", ROW, { x: 34.6, y: 50 }, 35, ["x 35"]],
    ["the width of another thing", ROW, { x: 17.4, y: 50 }, 17, ["from 35 to 45", "from 7 to 17"]],
    ["nothing when nothing is near", ROW, { x: 25, y: 50 }, 25, []],
    ["nothing when its words set its size", WORDS, { x: 34.6, y: 50 }, 34.6, []],
    ["one edge at a time when it is round", ROUND, { x: 34.8, y: 35.3 }, 35, ["x 35"]],
  ])("stretches to %s", (_, source, pointer, x, lines) => {
    expect(stretched(source, pointer)).toEqual({ x, lines });
  });
});
