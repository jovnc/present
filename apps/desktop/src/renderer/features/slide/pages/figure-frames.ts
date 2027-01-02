import {
  type Box,
  CAMERA_TOP,
  CameraEntrance,
  CameraKeyword,
  type CameraShot,
  cameraView,
  type Keyframe,
  type PageEntrance,
  PageEntranceType,
  Side as PageSide,
} from "@present/core";
import {
  CameraMotion,
  type CameraTarget,
  PageEntrance as EntranceVerb,
  type PageMoves,
  Side,
  SLIDE_HEIGHT,
  WHOLE,
} from "@present/figure";

const MOTIONS: Record<CameraMotion, CameraEntrance> = {
  [CameraMotion.Zoom]: CameraEntrance.Glide,
  [CameraMotion.Fade]: CameraEntrance.Fade,
  [CameraMotion.Jump]: CameraEntrance.Appear,
};
const ENTRANCES = {
  [EntranceVerb.Slide]: PageEntranceType.Slide,
  [EntranceVerb.Load]: PageEntranceType.Load,
} as const;
const KEYWORDS = {
  [Side.Top]: CameraKeyword.Top,
  [Side.Bottom]: CameraKeyword.Bottom,
  [WHOLE]: CameraKeyword.Out,
};
const SCREEN_SHAPE = SLIDE_HEIGHT / 100;
const AREAS = [WHOLE, Side.Top, Side.Bottom] as const;
const TENTHS = 10;
const TINY = 1e-6;

export function figureFrames(pageMoves: readonly PageMoves[]): Keyframe[] {
  let page: string | null = null;
  let shot = CAMERA_TOP;
  return pageMoves.map(({ entering, camera }) => {
    if (entering) {
      page = entering.page.name;
      shot = CAMERA_TOP;
    }
    if (camera) shot = shotOf(camera.target);
    return {
      page,
      pageEntrance: entering && entranceOf(entering),
      camera: shot,
      cameraEntrance: camera ? MOTIONS[camera.motion] : CameraEntrance.Appear,
    };
  });
}

function entranceOf(entering: NonNullable<PageMoves["entering"]>): PageEntrance {
  if (entering.entrance !== EntranceVerb.Push) return { type: ENTRANCES[entering.entrance] };
  const from = entering.from === Side.Left ? PageSide.Left : PageSide.Right;
  return { type: PageEntranceType.Push, from };
}

function shotOf(target: CameraTarget): CameraShot {
  if (typeof target === "string") return { keyword: KEYWORDS[target] };
  const { x, y, width, height = width * SCREEN_SHAPE } = target;
  const left = x - width / 2;
  const top = ((y - height / 2) / SLIDE_HEIGHT) * 100;
  if (target.height === undefined) return { box: { left, top, size: width } };
  return { fit: { left, top, width, height: (height / SLIDE_HEIGHT) * 100 } };
}

export function targetShowing(view: Box, pageHeight: number): CameraTarget {
  const area = AREAS.find((each) =>
    isClose(cameraView({ keyword: KEYWORDS[each] }, pageHeight), view),
  );
  if (area) return area;
  const width = rounded(view.size);
  const height = width * SCREEN_SHAPE;
  const middle = { x: view.left + view.size / 2, y: (view.top + view.size / 2) * SCREEN_SHAPE };
  return {
    x: roundedWithin(middle.x, width, 100),
    y: roundedWithin(middle.y, height, pageHeight * SCREEN_SHAPE),
    width,
  };
}

function isClose(one: Box, other: Box): boolean {
  const edges = ["left", "top", "size"] as const;
  return edges.every((edge) => Math.abs(one[edge] - other[edge]) < 0.5 / TENTHS);
}

function roundedWithin(middle: number, size: number, extent: number): number {
  const least = Math.ceil((size / 2) * TENTHS - TINY) / TENTHS;
  const most = Math.floor((extent - size / 2) * TENTHS + TINY) / TENTHS;
  return least > most ? rounded(middle) : Math.min(Math.max(rounded(middle), least), most);
}

function rounded(value: number): number {
  return Math.round(value * TENTHS) / TENTHS;
}
