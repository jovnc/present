export enum CameraKeyword {
  Top = "top",
  Bottom = "bottom",
  Out = "out",
}

export enum CameraEntrance {
  Glide = "glide",
  Fade = "fade",
  Appear = "appear",
}

export type Box = { left: number; top: number; size: number };
export type Region = { left: number; top: number; width: number; height: number };
export type CameraShot = { box: Box } | { fit: Region } | { keyword: CameraKeyword };
export type CameraMove = { shot: CameraShot; entrance: CameraEntrance };
export type CameraTransform = { scale: number; x: number; y: number };

export const CAMERA_TOP: CameraShot = { keyword: CameraKeyword.Top };

const SCREEN = 100;

const KEYWORD_SHOTS: Record<CameraKeyword, (pageHeight: number) => CameraShot> = {
  [CameraKeyword.Top]: () => ({ box: { left: 0, top: 0, size: SCREEN } }),
  [CameraKeyword.Bottom]: (pageHeight) => ({
    box: { left: 0, top: pageHeight - SCREEN, size: SCREEN },
  }),
  [CameraKeyword.Out]: (pageHeight) => ({
    fit: { left: 0, top: 0, width: SCREEN, height: pageHeight },
  }),
};

export function cameraView(shot: CameraShot, pageHeight: number): Box {
  const height = Math.max(SCREEN, pageHeight);
  if ("keyword" in shot) return cameraView(KEYWORD_SHOTS[shot.keyword](height), height);
  if ("fit" in shot) return fitted(shot.fit, height);
  const { box } = shot;
  return showsPage(box, height)
    ? box
    : fitted({ left: box.left, top: box.top, width: box.size, height: box.size }, height);
}

export function cameraTransform(shot: CameraShot, pageHeight: number): CameraTransform {
  const { left, top, size } = cameraView(shot, pageHeight);
  const scale = SCREEN / size;
  return { scale, x: -left * scale, y: -top * scale };
}

function fitted(region: Region, pageHeight: number): Box {
  const size = Math.max(region.width, region.height);
  return {
    left: along(region.left + region.width / 2 - size / 2, size, SCREEN),
    top: along(region.top + region.height / 2 - size / 2, size, pageHeight),
    size,
  };
}

function along(start: number, size: number, extent: number): number {
  return size <= extent ? Math.min(Math.max(start, 0), extent - size) : (extent - size) / 2;
}

function showsPage(box: Box, pageHeight: number): boolean {
  const shared = (start: number, extent: number) =>
    Math.min(start + box.size, extent) - Math.max(start, 0);
  return shared(box.left, SCREEN) > 0 && shared(box.top, pageHeight) > 0;
}
