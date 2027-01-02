import { expect, it } from "vitest";

import { rotationDragged } from "./turns";

const CENTER = { x: 50, y: 30 };

function pointAt(degrees: number) {
  const angle = (degrees * Math.PI) / 180;
  return { x: CENTER.x + Math.sin(angle) * 10, y: CENTER.y - Math.cos(angle) * 10 };
}

it.each([
  { turns: "clockwise in whole degrees", from: 0, to: 40.4, held: 0, next: 40 },
  { turns: "on from the angle it had", from: 30, to: 50, held: 30, next: 50 },
  {
    turns: "by how far the pointer went, wherever it took hold",
    from: 180,
    to: 200,
    held: 0,
    next: 20,
  },
  { turns: "back past the top without going below 0", from: 0, to: -20, held: 0, next: 340 },
  { turns: "onto a quarter turn from 3 degrees away", from: 0, to: 92.9, held: 0, next: 90 },
  { turns: "upright from just short of a whole turn", from: 0, to: 357.5, held: 0, next: 0 },
  { turns: "past a quarter turn from 4 degrees away", from: 0, to: 94, held: 0, next: 94 },
  { turns: "in steps of 15 with Shift", from: 0, to: 50, held: 0, isStepped: true, next: 45 },
])("turns $turns", ({ from, to, held, isStepped = false, next }) => {
  expect(rotationDragged(held, CENTER, pointAt(from), pointAt(to), isStepped)).toBe(next);
});
