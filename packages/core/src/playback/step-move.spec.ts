import { describe, expect, it } from "vitest";

import { CAMERA_TOP, CameraEntrance, type CameraMove } from "../presentation/camera";
import {
  type PageEntrance,
  PageEntranceType,
  type PageMove,
  Side,
  SLIDE,
} from "../presentation/page";
import { keyframes } from "./keyframes";
import { stepMove } from "./step-move";

const { Glide, Fade, Appear } = CameraEntrance;
const PUSH: PageEntrance = { type: PageEntranceType.Push, from: Side.Left };
const page = (to: string, entrance = SLIDE): PageMove => ({ to, entrance });
const chart: CameraMove = { shot: { box: { left: 10, top: 55, size: 40 } }, entrance: Fade };
const table: CameraMove = {
  shot: { fit: { left: 0, top: 120, width: 100, height: 30 } },
  entrance: Glide,
};

const [BLANK, OPENING, CHART, TABLE, PLAIN] = [0, 1, 2, 3, 4];
const frames = keyframes([
  { page: null, camera: null },
  { page: page("a.html"), camera: table },
  { page: null, camera: chart },
  { page: page("b.html", PUSH), camera: table },
  { page: page("c.html"), camera: null },
]);

const move = (from: number | null, to: number) => stepMove(frames, from, to, false);
const interruptedMove = (from: number, to: number) => stepMove(frames, from, to, true);

describe("stepMove", () => {
  it("plays the entrance of the step it crosses, forward and back", () => {
    const fade = { transition: null, start: null, entrance: Fade };
    expect(move(OPENING, CHART)).toEqual({ ...fade, to: chart.shot });
    expect(move(CHART, OPENING)).toEqual({ ...fade, to: table.shot });
  });

  it("moves a new page's camera from its top, unless the shot just appears", () => {
    expect(move(BLANK, OPENING)).toEqual({
      transition: null,
      start: CAMERA_TOP,
      to: table.shot,
      entrance: Glide,
    });
    expect(move(CHART, TABLE)).toEqual({
      transition: { entrance: PUSH, back: false },
      start: CAMERA_TOP,
      to: table.shot,
      entrance: Glide,
    });
    const plain = move(TABLE, PLAIN);
    expect(plain).toMatchObject({ transition: { entrance: SLIDE, back: false }, entrance: Appear });
    expect(plain.start).toBe(plain.to);
  });

  it("takes the page back by the entrance it crosses, already on its shot", () => {
    const back = move(TABLE, CHART);
    expect(back).toEqual({
      transition: { entrance: PUSH, back: true },
      start: chart.shot,
      to: chart.shot,
      entrance: Appear,
    });
    expect(back.start).toBe(back.to);
  });

  it("takes back a page that came in again the same way", () => {
    const again = [frames[CHART]!, { ...frames[CHART]!, pageEntrance: PUSH, camera: CAMERA_TOP }];
    expect(stepMove(again, 1, 0, false)).toEqual({
      transition: { entrance: PUSH, back: true },
      start: chart.shot,
      to: chart.shot,
      entrance: Appear,
    });
  });

  it("cuts to the first step shown and to a step it jumps to", () => {
    const cut = { transition: null, start: null, entrance: Appear };
    expect(move(null, CHART)).toEqual({ ...cut, to: chart.shot });
    expect(move(OPENING, TABLE)).toEqual({ ...cut, to: table.shot });
  });

  it("starts from the shot an interrupted move was heading for, unless the page changes", () => {
    expect(interruptedMove(OPENING, CHART).start).toBe(table.shot);
    expect(interruptedMove(CHART, TABLE).start).toBe(CAMERA_TOP);
  });
});
