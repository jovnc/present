import { CameraEntrance, CameraKeyword, PageEntranceType, Side } from "@present/core";
import { runFigure } from "@present/figure";
import { describe, expect, it } from "vitest";

import { figureFrames } from "./figure-frames";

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
        pageEntrance: { type: PageEntranceType.Push, from: Side.Right },
        camera: top,
      },
      { ...still, camera: bottom, cameraEntrance: Fade },
      { ...still, camera: bottom },
      { ...still, pageEntrance: { type: PageEntranceType.Load }, camera: top },
    ]);
  });
});

function framesOf(source: string) {
  const result = runFigure(source, () => 0);
  return result.ok ? figureFrames(result.figure.pageMoves) : result.error;
}
