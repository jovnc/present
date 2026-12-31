import { expect, it } from "vitest";

import { nudged } from "./moments";

const LENGTHS = [0, 1.2, 0.6];
const END = Infinity;

it.each([
  { from: { step: 1, seconds: 0.5 }, by: 1, to: { step: 1, seconds: 0.6 } },
  { from: { step: 1, seconds: 1.15 }, by: 1, to: { step: 1, seconds: END } },
  { from: { step: 1, seconds: END }, by: 1, to: { step: 2, seconds: 0 } },
  { from: { step: 2, seconds: END }, by: 1, to: { step: 2, seconds: END } },
  { from: { step: 1, seconds: END }, by: -1, to: { step: 1, seconds: 1.1 } },
  { from: { step: 1, seconds: 0.04 }, by: -1, to: { step: 1, seconds: 0 } },
  { from: { step: 1, seconds: 0 }, by: -1, to: { step: 0, seconds: END } },
  { from: { step: 0, seconds: END }, by: -1, to: { step: 0, seconds: END } },
] as const)("moves the playhead from $from by $by", ({ from, by, to }) => {
  expect(nudged(LENGTHS, from, by)).toEqual(to);
});
