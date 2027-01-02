import { expect, it } from "vitest";

import { frameAt } from "../../../animation/frame";
import { run } from "../../../fixtures";
import { firstAlong, nearestTo } from "./places";

const RIGHT = { x: 1, y: 0 };
const UP = { x: 0, y: -1 };
const DOWN_RIGHT = { x: Math.SQRT1_2, y: Math.SQRT1_2 };

const box = (name: string, x: number, y: number, more = "width=8, height=8") =>
  `Box("${name}", at=(${x}, ${y}), ${more})`;
const drawnBy = (...boxes: string[]) =>
  frameAt(run(boxes.join("\n")), { step: 0, seconds: Infinity });
const LONG = "width=24, height=2, rotation=45";

it.each([
  ["the nearer of two straight ahead", RIGHT, [box("far", 90, 28), box("near", 60, 28)], "near"],
  ["the one straight above", UP, [box("near", 60, 28), box("above", 40, 8)], "above"],
  ["nothing when the only one is behind", RIGHT, [box("behind", 10, 28)], undefined],
  ["the one on a slant", DOWN_RIGHT, [box("near", 60, 28), box("slant", 55, 45)], "slant"],
  ["nothing when the only one is to the side", RIGHT, [box("beside", 60, 45)], undefined],
  [
    "the one ahead, not a turned one running alongside",
    DOWN_RIGHT,
    [box("alongside", 60, 32, LONG), box("ahead", 60, 48)],
    "ahead",
  ],
  [
    "the one ahead, not a turned circle beside the way",
    RIGHT,
    ['Circle("round", at=(60, 40), radius=10, rotation=45)', box("ahead", 85, 28)],
    "ahead",
  ],
  [
    "a turned triangle the way runs through",
    RIGHT,
    ['Triangle("tri", at=(70, 16), width=20, height=20, rotation=45)', box("ahead", 95, 28)],
    "tri",
  ],
])("finds %s", (_, way, boxes, first) => {
  expect(firstAlong({ x: 40, y: 28 }, way, drawnBy(...boxes))?.look.text).toBe(first);
});

it.each([
  ["reaches a turned box from just off its edge", 53, 28, box("long", 50, 28, LONG), "long"],
  ["leaves the empty corner beside a turned box", 42, 36, box("long", 50, 28, LONG), undefined],
  [
    "leaves a turned circle that is out of reach",
    60,
    24,
    'Circle("round", at=(60, 40), radius=10, rotation=45)',
    undefined,
  ],
])("%s", (_, x, y, made, name) => {
  expect(nearestTo({ x, y }, drawnBy(made), 3)?.look.text).toBe(name);
});
