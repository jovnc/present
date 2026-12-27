import { describe, expect, it } from "vitest";

import { CAMERA_TOP, CameraEntrance, type CameraMove } from "../presentation/camera";
import { type PageEntrance, PageEntranceType, type PageMove, SLIDE } from "../presentation/page";
import { keyframes } from "./keyframes";

const { Glide, Fade, Appear } = CameraEntrance;
const LOAD: PageEntrance = { type: PageEntranceType.Load };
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
