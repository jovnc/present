import {
  CAMERA_TOP,
  CameraEntrance,
  CameraKeyword,
  type CameraShot,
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
