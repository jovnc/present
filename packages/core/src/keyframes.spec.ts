import { describe, expect, it } from "vitest";

import { CAMERA_TOP, CameraEntrance, type CameraMove } from "./camera";
import { cameraMotion, keyframes } from "./keyframes";

const { Glide, Fade, Appear } = CameraEntrance;
const chart: CameraMove = { shot: { box: { left: 10, top: 55, size: 40 } }, entrance: Fade };
const table: CameraMove = {
  shot: { fit: { left: 0, top: 120, width: 100, height: 30 } },
  entrance: Glide,
};

describe("keyframes", () => {
  it("carries the page and camera until a step changes them, and a new page starts at its top", () => {
    const frames = keyframes([
      { page: null, camera: null },
      { page: "a.html", camera: chart },
      { page: null, camera: null },
      { page: "a.html", camera: null },
      { page: "b.html", camera: null },
      { page: "c.html", camera: table },
    ]);
    expect(frames).toEqual([
      { page: null, camera: CAMERA_TOP, entrance: Appear },
      { page: "a.html", camera: chart.shot, entrance: Fade },
      { page: "a.html", camera: chart.shot, entrance: Appear },
      { page: "a.html", camera: chart.shot, entrance: Appear },
      { page: "b.html", camera: CAMERA_TOP, entrance: Appear },
      { page: "c.html", camera: table.shot, entrance: Glide },
    ]);
  });
});

describe("cameraMotion", () => {
  const frames = keyframes([
    { page: "a.html", camera: null },
    { page: null, camera: chart },
    { page: "b.html", camera: table },
  ]);

  it("moves forward by the step's entrance, from the top of a new page", () => {
    expect(cameraMotion(frames, null, 0)).toEqual({
      start: null,
      to: CAMERA_TOP,
      entrance: Appear,
    });
    expect(cameraMotion(frames, 0, 1)).toEqual({ start: null, to: chart.shot, entrance: Fade });
    expect(cameraMotion(frames, 1, 2)).toEqual({
      start: CAMERA_TOP,
      to: table.shot,
      entrance: Glide,
    });
  });

  it("moves back by the entrance it crosses, and at once across a page change", () => {
    expect(cameraMotion(frames, 1, 0)).toEqual({ start: null, to: CAMERA_TOP, entrance: Fade });
    expect(cameraMotion(frames, 2, 1)).toEqual({ start: null, to: chart.shot, entrance: Appear });
  });
});
