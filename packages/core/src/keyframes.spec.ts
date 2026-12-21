import { describe, expect, it } from "vitest";

import { CAMERA_TOP, CameraEntrance, type CameraMove } from "./camera";
import { cameraMotion, keyframes, pageTransition, stepMove } from "./keyframes";
import { type PageEntrance, PageEntranceType, type PageMove, Side, SLIDE } from "./page";

const { Glide, Fade, Appear } = CameraEntrance;
const LOAD: PageEntrance = { type: PageEntranceType.Load };
const PUSH_LEFT: PageEntrance = { type: PageEntranceType.Push, from: Side.Left };
const page = (to: string, entrance = SLIDE): PageMove => ({ to, entrance });
const chart: CameraMove = { shot: { box: { left: 10, top: 55, size: 40 } }, entrance: Fade };
const table: CameraMove = {
  shot: { fit: { left: 0, top: 120, width: 100, height: 30 } },
  entrance: Glide,
};

describe("keyframes", () => {
  it("carries the page and camera until a step changes them, and a new page starts at its top", () => {
    const frames = keyframes([
      { page: null, camera: null },
      { page: page("a.html"), camera: chart },
      { page: null, camera: null },
      { page: page("a.html"), camera: null },
      { page: page("b.html", LOAD), camera: null },
      { page: page("c.html"), camera: table },
    ]);
    expect(frames).toEqual([
      { page: null, pageEntrance: null, camera: CAMERA_TOP, cameraEntrance: Appear },
      { page: "a.html", pageEntrance: null, camera: chart.shot, cameraEntrance: Fade },
      { page: "a.html", pageEntrance: null, camera: chart.shot, cameraEntrance: Appear },
      { page: "a.html", pageEntrance: null, camera: chart.shot, cameraEntrance: Appear },
      { page: "b.html", pageEntrance: LOAD, camera: CAMERA_TOP, cameraEntrance: Appear },
      { page: "c.html", pageEntrance: SLIDE, camera: table.shot, cameraEntrance: Glide },
    ]);
  });
});

describe("pageTransition", () => {
  const frames = keyframes([
    { page: page("a.html"), camera: null },
    { page: null, camera: chart },
    { page: page("b.html", PUSH_LEFT), camera: null },
    { page: page("c.html"), camera: null },
  ]);

  it("plays the arriving page's entrance forward and the crossed one back, and nothing else", () => {
    expect(pageTransition(frames, null, 0)).toBeNull();
    expect(pageTransition(frames, 0, 1)).toBeNull();
    expect(pageTransition(frames, 1, 2)).toEqual({ entrance: PUSH_LEFT, back: false });
    expect(pageTransition(frames, 3, 2)).toEqual({ entrance: SLIDE, back: true });
    expect(pageTransition(frames, 1, 3)).toBeNull();
  });
});

describe("cameraMotion", () => {
  const frames = keyframes([
    { page: page("a.html"), camera: null },
    { page: null, camera: chart },
    { page: page("b.html"), camera: table },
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

describe("stepMove", () => {
  const frames = keyframes([
    { page: page("a.html"), camera: chart },
    { page: page("b.html"), camera: table },
    { page: null, camera: chart },
  ]);

  it("lands a new page on its top before a glide, on the shot going back, and restarts an interrupted move", () => {
    expect(stepMove(frames, 0, 1, false).transition?.arrival).toEqual(CAMERA_TOP);
    expect(stepMove(frames, 1, 0, false).transition?.arrival).toEqual(chart.shot);
    expect(stepMove(frames, 1, 2, false).start).toBeNull();
    expect(stepMove(frames, 1, 2, true).start).toEqual(table.shot);
  });
});
