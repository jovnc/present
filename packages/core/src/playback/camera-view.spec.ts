import { describe, expect, it } from "vitest";

import { CameraKeyword } from "../presentation/camera";
import { cameraView } from "./camera-view";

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
