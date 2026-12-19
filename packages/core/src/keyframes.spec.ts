import { describe, expect, it } from "vitest";

import type { Area } from "./canvas";
import { walkSteps } from "./keyframes";
import type { CameraMove, Step } from "./presentation";

const chart: Area = { left: 10, top: 50, width: 40, height: 40 };

const step = (overrides: Partial<Step> = {}): Step => ({
  name: null,
  description: "",
  notes: "",
  page: null,
  elements: [],
  ...overrides,
});

const zoom = (target: CameraMove["target"]): CameraMove => ({
  kind: "camera",
  effect: "glide",
  target,
});

describe("walkSteps", () => {
  it("shows the blank canvas until a step sets a page", () => {
    const { keyframes } = walkSteps([step(), step({ page: "a.html" }), step()]);
    expect(keyframes.map((keyframe) => keyframe.page)).toEqual([null, "a.html", "a.html"]);
  });

  it("keeps the camera where its last move left it", () => {
    const { keyframes } = walkSteps([
      step({ page: "a.html", elements: [zoom({ to: "area", area: chart, name: null })] }),
      step(),
      step({ elements: [zoom({ to: "bottom" })] }),
    ]);
    expect(keyframes.map((keyframe) => keyframe.camera)).toEqual([
      { to: "area", area: chart },
      { to: "area", area: chart },
      { to: "bottom" },
    ]);
  });

  it("goes back to a named zoom area", () => {
    const { keyframes, problems } = walkSteps([
      step({ page: "a.html", elements: [zoom({ to: "area", area: chart, name: "chart" })] }),
      step({ elements: [zoom({ to: "top" })] }),
      step({ elements: [zoom({ to: "named", name: "chart" })] }),
    ]);
    expect(problems).toEqual([]);
    expect(keyframes[2]?.camera).toEqual({ to: "area", area: chart });
  });

  it("puts the camera at the top of a new page and forgets the old page's zoom area names", () => {
    const { keyframes, problems } = walkSteps([
      step({ page: "a.html", elements: [zoom({ to: "area", area: chart, name: "chart" })] }),
      step({ page: "b.html" }),
      step({ elements: [zoom({ to: "named", name: "chart" })] }),
    ]);
    expect(keyframes[1]?.camera).toEqual({ to: "top" });
    expect(keyframes[2]?.camera).toEqual({ to: "top" });
    expect(problems).toEqual([
      { step: 2, message: expect.stringContaining('Step 3 zooms back to "chart"') },
    ]);
  });
});
