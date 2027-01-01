import { expect, it } from "vitest";

import { firstAlong } from "./places";

const box = (x: number, y: number) => ({ box: { x, y, width: 10, height: 10 } });
const [near, far, above, behind, beside] = [
  box(30, 0),
  box(60, 0),
  box(0, -30),
  box(-30, 0),
  box(30, 20),
];
const RIGHT = { x: 1, y: 0 };
const UP = { x: 0, y: -1 };

it.each([
  { finds: "the nearer of two straight ahead", way: RIGHT, among: [far, near], first: near },
  { finds: "the one straight above when going up", way: UP, among: [near, above], first: above },
  { finds: "nothing when the only one is behind", way: RIGHT, among: [behind], first: undefined },
  {
    finds: "nothing when the only one is off to the side",
    way: RIGHT,
    among: [beside],
    first: undefined,
  },
])("finds $finds", ({ way, among, first }) => {
  expect(firstAlong({ x: 5, y: 0 }, way, among)).toBe(first);
});
