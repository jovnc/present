import { describe, expect, it } from "vitest";

import {
  headAt,
  momentAt,
  scaleOf,
  secondsAt,
  snapTime,
  spanOf,
  stepAt,
  ticksIn,
  xOf,
} from "./scale";

const scale = scaleOf([0, 2, 0.6], 100);

describe("laying steps side by side", () => {
  it("gives a step the room its animations need, and never too little", () => {
    expect(scale.sections.map(({ x, width }) => [x, width])).toEqual([
      [0, 104],
      [104, 242],
      [346, 104],
    ]);
    expect(scale.width).toBe(450);
  });

  it.each([
    { step: 1, seconds: 0 },
    { step: 1, seconds: 1.5 },
    { step: 2, seconds: 0.5 },
  ])("finds the moment at a place, and the place of a moment", (moment) => {
    expect(momentAt(scale, xOf(scale, moment))).toEqual(moment);
  });

  it("rests once a step's animations are over", () => {
    expect(momentAt(scale, 104 + 8 + 215)).toEqual({ step: 1, seconds: Infinity });
    expect(headAt(scale, { step: 1, seconds: Infinity })).toBe(104 + 8 + 200);
  });

  it("keeps a dragged animation in its own step until it is well outside", () => {
    expect([90, 60, 360].map((x) => stepAt(scale, x, 1))).toEqual([1, 0, 2]);
    expect(secondsAt(scale, 1, 90)).toBeLessThan(0);
  });

  it("shows how long something stays, up to the end of the slide", () => {
    const from = { step: 0, seconds: 0 };
    expect(spanOf(scale, { from, to: { step: 1, seconds: 1 } })).toEqual({ left: 0, width: 212 });
    expect(spanOf(scale, { from, to: null })).toEqual({ left: 0, width: 450 });
  });
});

describe("reading times", () => {
  it.each([
    [60, [0, 1, 2]],
    [100, [0, 0.5, 1, 1.5, 2]],
  ])("labels only as many ticks as fit at %s pixels a second", (perSecond, labels) => {
    const [section] = scaleOf([2], perSecond).sections;
    const ticks = section ? ticksIn(section, perSecond) : [];
    expect(ticks.filter(({ isMain }) => isMain).map(({ seconds }) => seconds)).toEqual(labels);
  });

  it("snaps to what is near, and otherwise to a tenth of a second", () => {
    expect(snapTime(0.63, [0, 0.65, 0.6], 0.05)).toEqual({ seconds: 0.65, mark: 0.65 });
    expect(snapTime(0.97, [0, 0.65], 0.05)).toEqual({ seconds: 1, mark: null });
  });
});
