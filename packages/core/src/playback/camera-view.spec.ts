import { describe, expect, it } from "vitest";

import { CameraKeyword } from "../presentation/camera";
import { cameraView, moveView, zoomView } from "./camera-view";

describe("cameraView", () => {
  it("shows a box as given, past the page's edges too, and moves one that misses the page onto it", () => {
    expect(cameraView({ box: { left: 10, top: 55, size: 40 } }, 300)).toEqual({
      left: 10,
      top: 55,
      size: 40,
    });
    expect(cameraView({ box: { left: -10, top: -10, size: 120 } }, 300)).toEqual({
      left: -10,
      top: -10,
      size: 120,
    });
    expect(cameraView({ box: { left: 150, top: 0, size: 40 } }, 300)).toEqual({
      left: 60,
      top: 0,
      size: 40,
    });
  });

  it("widens a fit to 16:9 around its centre, kept inside the page or centred on it", () => {
    expect(cameraView({ fit: { left: 0, top: 120, width: 100, height: 30 } }, 300)).toEqual({
      left: 0,
      top: 85,
      size: 100,
    });
    expect(cameraView({ fit: { left: 70, top: 280, width: 40, height: 20 } }, 300)).toEqual({
      left: 60,
      top: 260,
      size: 40,
    });
    expect(cameraView({ keyword: CameraKeyword.Out }, 300)).toEqual({
      left: -100,
      top: 0,
      size: 300,
    });
  });

  it("frames the first and last screens, and the whole of a one-screen page for every keyword", () => {
    expect(cameraView({ keyword: CameraKeyword.Top }, 250)).toEqual({ left: 0, top: 0, size: 100 });
    expect(cameraView({ keyword: CameraKeyword.Bottom }, 250)).toEqual({
      left: 0,
      top: 150,
      size: 100,
    });
    for (const keyword of Object.values(CameraKeyword)) {
      expect(cameraView({ keyword }, 60)).toEqual({ left: 0, top: 0, size: 100 });
    }
  });
});

describe("moving a view", () => {
  const CLOSE = { left: 30, top: 40, size: 50 };
  it.each([
    ["by a share of what it shows", CLOSE, { x: 0.1, y: -0.5 }, 300, [35, 15, 50]],
    ["no further than the top left", CLOSE, { x: -2, y: -2 }, 300, [0, 0, 50]],
    ["no further than the bottom right", CLOSE, { x: 2, y: 9 }, 300, [50, 250, 50]],
    ["to the end of a very tall page", CLOSE, { x: 0, y: 99 }, 1200, [30, 1150, 50]],
    ["within one screen on a page shorter than it", CLOSE, { x: 0, y: 2 }, 60, [30, 50, 50]],
    [
      "down but not across when it is wider than the page",
      { left: -50, top: 0, size: 200 },
      { x: 0.2, y: 0.2 },
      300,
      [-50, 40, 200],
    ],
  ])("moves it %s", (_, view, by, pageHeight, [left, top, size]) => {
    expect(moveView(view, by, pageHeight)).toEqual({ left, top, size });
  });
});

describe("zooming a view", () => {
  const SCREEN = { left: 0, top: 100, size: 100 };
  const MIDDLE = { x: 0.5, y: 0.5 };
  const CORNER = { x: 1, y: 0 };
  it.each([
    ["in around its middle", SCREEN, 2, MIDDLE, 300, [25, 125, 50]],
    ["in on a corner", SCREEN, 2, CORNER, 300, [50, 100, 50]],
    ["in to a tenth of the page's width", SCREEN, 99, CORNER, 300, [90, 100, 10]],
    ["no further in than it is", { left: 9, top: 9, size: 5 }, 2, CORNER, 300, [9, 9, 5]],
    [
      "out from an edge, onto the page",
      { left: 90, top: 0, size: 10 },
      0.5,
      MIDDLE,
      300,
      [80, 0, 20],
    ],
    ["out to the whole of a tall page", SCREEN, 0.01, CORNER, 1200, [-550, 0, 1200]],
    [
      "out to one screen on a page shorter than it",
      { left: 40, top: 20, size: 20 },
      0.01,
      CORNER,
      60,
      [0, 0, 100],
    ],
  ])("zooms %s", (_, view, by, around, pageHeight, [left, top, size]) => {
    expect(zoomView(view, by, around, pageHeight)).toEqual({ left, top, size });
  });
});
