import { CameraEntrance, CameraKeyword, PageEntranceType, Side as PageSide } from "@present/core";
import { runFigure, Side, WHOLE } from "@present/figure";
import { describe, expect, it } from "vitest";

import { figureFrames, targetShowing } from "./figure-frames";

describe("turning a figure's page moves into camera frames", () => {
  it.each([
    ["(72, 32.0625, 46)", { box: { left: 49, top: 34, size: 46 } }],
    ["(25, 70.3125, 50)", { box: { left: 0, top: 100, size: 50 } }],
    ["(50, 56.25, 100, 112.5)", { fit: { left: 0, top: 0, width: 100, height: 200 } }],
    ["TOP", { keyword: CameraKeyword.Top }],
    ["BOTTOM", { keyword: CameraKeyword.Bottom }],
    ["WHOLE", { keyword: CameraKeyword.Out }],
  ])("points the camera at %s", (target, camera) => {
    expect(framesOf(`WebPage("a.html").zoom_to(${target})`)).toEqual([
      {
        page: "a.html",
        pageEntrance: { type: PageEntranceType.Slide },
        camera,
        cameraEntrance: CameraEntrance.Glide,
      },
    ]);
  });

  it("keeps the camera's place until a page comes in, which starts at its top", () => {
    const source = `
step()
a = WebPage("a.html").push_in(RIGHT)
step()
a.fade_to(BOTTOM)
step()
step()
a.load_in()
`;
    const [top, bottom] = [CameraKeyword.Top, CameraKeyword.Bottom].map((keyword) => ({ keyword }));
    const { Appear, Fade } = CameraEntrance;
    const still = { page: "a.html", pageEntrance: null, cameraEntrance: Appear };
    expect(framesOf(source)).toEqual([
      { ...still, page: null, camera: top },
      {
        ...still,
        pageEntrance: { type: PageEntranceType.Push, from: PageSide.Right },
        camera: top,
      },
      { ...still, camera: bottom, cameraEntrance: Fade },
      { ...still, camera: bottom },
      { ...still, pageEntrance: { type: PageEntranceType.Load }, camera: top },
    ]);
  });
});

describe("writing what the camera shows as a target", () => {
  it.each([
    ["an area", { left: 49, top: 34, size: 46 }, 300, { x: 72, y: 32.1, width: 46 }],
    [
      "rounded to one decimal",
      { left: 1.234, top: 50, size: 33.333 },
      300,
      { x: 17.9, y: 37.5, width: 33.3 },
    ],
    [
      "rounded onto the page at its start",
      { left: 0, top: 0, size: 46.3 },
      300,
      { x: 23.2, y: 13.1, width: 46.3 },
    ],
    [
      "rounded onto the page at its end",
      { left: 53.7, top: 253.7, size: 46.3 },
      300,
      { x: 76.8, y: 155.7, width: 46.3 },
    ],
    ["the top", { left: 0, top: 0, size: 100 }, 300, Side.Top],
    ["the bottom", { left: 0, top: 199.99, size: 100 }, 300, Side.Bottom],
    ["the whole page", { left: -100, top: 0, size: 300 }, 300, WHOLE],
    [
      "an area wider than the page",
      { left: -50, top: 100, size: 200 },
      300,
      { x: 50, y: 112.5, width: 200 },
    ],
  ])("writes %s", (_, view, pageHeight, target) => {
    expect(targetShowing(view, pageHeight)).toEqual(target);
  });
});

function framesOf(source: string) {
  const result = runFigure(source, () => 0);
  return result.ok ? figureFrames(result.figure.pageMoves) : result.error;
}
