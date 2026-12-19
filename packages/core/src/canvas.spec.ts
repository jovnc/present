import { describe, expect, it } from "vitest";

import { cameraTransform, cameraView, interpolateTransform, ONE_SCREEN } from "./canvas";

const area = (left: number, top: number, width: number, height: number) => ({
  to: "area" as const,
  area: { left, top, width, height },
});

describe("cameraView", () => {
  it("shows a 16:9 zoom area exactly as given, past the page's edges too", () => {
    expect(cameraView(area(-15, -15, 130, 130), ONE_SCREEN)).toEqual({
      left: -15,
      top: -15,
      size: 130,
    });
  });

  it("widens any other shape to 16:9 around its center", () => {
    expect(cameraView(area(10, 20, 40, 10), ONE_SCREEN)).toEqual({ left: 10, top: 5, size: 40 });
  });

  it("keeps a widened area inside the page", () => {
    expect(cameraView(area(0, 90, 40, 20), ONE_SCREEN)).toEqual({ left: 0, top: 60, size: 40 });
  });

  it("goes to the last screen for bottom and fits the whole page for out", () => {
    const tallPage = { height: 250 };
    expect(cameraView({ to: "bottom" }, tallPage)).toEqual({ left: 0, top: 150, size: 100 });
    expect(cameraView({ to: "out" }, tallPage)).toEqual({ left: -75, top: 0, size: 250 });
  });
});

describe("cameraTransform", () => {
  it("scales and offsets the canvas so the view fills the screen", () => {
    expect(cameraTransform({ left: 10, top: 5, size: 40 })).toEqual({
      scale: 2.5,
      x: -25,
      y: -12.5,
    });
  });

  it("interpolates between two transforms", () => {
    const from = { scale: 1, x: 0, y: 0 };
    const to = { scale: 3, x: -40, y: -20 };
    expect(interpolateTransform(from, to, 0.5)).toEqual({ scale: 2, x: -20, y: -10 });
  });
});
