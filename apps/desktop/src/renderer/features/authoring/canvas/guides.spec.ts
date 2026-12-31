import { frameAt, planMoves, runFigure } from "@present/figure";
import { describe, expect, it } from "vitest";

import { snapMove } from "./guides";

const SOURCE = `small = Box(at=(30, 40), width=10)
wide = Box(at=(60, 20), width=29)
`;
const START = { step: 0, seconds: 0 };

function dragged(x: number, isSnapping = true) {
  const result = runFigure(SOURCE, (text, size) => text.length * size);
  if (!result.ok) throw new Error(result.error.code);
  const { figure } = result;
  const small = figure.objects.slice(0, 1);
  const plan = planMoves(figure, small, START);
  if (!plan.ok) throw new Error(plan.reason);
  const ids = small.map(({ id }) => id);
  const snapped = snapMove(frameAt(figure, START), ids, plan.moves, { x, y: 0 }, isSnapping);
  return { x: snapped.by.x, lines: snapped.guides.map(({ axis, at }) => `${axis} ${at}`) };
}

describe("snapping while dragging", () => {
  it("lines up middles even when an edge is nearer", () => {
    expect(dragged(20.3)).toEqual({ x: 20, lines: ["x 50"] });
    expect(dragged(29.6)).toEqual({ x: 30, lines: ["x 60"] });
  });

  it("lines up edges with edges, never with middles", () => {
    expect(dragged(10.3)).toEqual({ x: 10.5, lines: ["x 45.5"] });
    expect(dragged(24.8).lines).toEqual([]);
  });

  it("leaves things alone when snapping is off", () => {
    expect(dragged(20.3, false)).toEqual({ x: 20.3, lines: [] });
  });
});
