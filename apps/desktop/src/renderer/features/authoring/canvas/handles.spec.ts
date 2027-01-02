import { expect, it } from "vitest";

import { run } from "@/fixtures/run";

import { adjusted, HandleKind } from "./handles";

it.each([
  { rotation: 0, to: { x: 66.5, y: 29 } },
  { rotation: 90, to: { x: 49, y: 36.5 } },
])("keeps exact proportions when a corner is dragged evenly at $rotation degrees", (drag) => {
  const figure = run(
    `box = Box("a", at=(50, 20), width=16, height=9, rotation=${drag.rotation})\n`,
  );
  const moved = adjusted(
    figure,
    figure.objects,
    { step: 0, seconds: 0 },
    {
      handle: { kind: HandleKind.Corner, grip: { x: 1, y: 1 } },
      from: { x: 58, y: 24.5 },
      to: drag.to,
      isEven: true,
      grid: { x: 0.5, y: 0.5 },
    },
  );
  const [, width, height] =
    /width=([\d.]+), height=([\d.]+)/.exec(moved?.figure.program.source ?? "") ?? [];
  expect(Number(width)).toBeGreaterThan(16);
  expect(Number(height)).toBeCloseTo((Number(width) * 9) / 16, 2);
});

it("grows a narrow picture a little when it is dragged a little", () => {
  const figure = run('Image("tall.png", at=(50, 28), width=0.5, height=30)\n');
  const moved = adjusted(
    figure,
    figure.objects,
    { step: 0, seconds: 0 },
    {
      handle: { kind: HandleKind.Corner, grip: { x: 1, y: 1 } },
      from: { x: 50.25, y: 43 },
      to: { x: 50.25, y: 44 },
      isEven: true,
      grid: { x: 0.5, y: 0.5 },
    },
  );
  expect(moved?.figure.program.source).toContain("width=0.52, height=31");
});
