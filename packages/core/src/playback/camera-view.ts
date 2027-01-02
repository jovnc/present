import { type Box, CameraKeyword, type CameraShot, type Region } from "../presentation/camera";

export type CameraTransform = { scale: number; x: number; y: number };

export type ScreenShare = { x: number; y: number };

const SCREEN = 100;
const CLOSEST = SCREEN / 10;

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
  return viewTransform(cameraView(shot, pageHeight));
}

export function viewTransform({ left, top, size }: Box): CameraTransform {
  const scale = SCREEN / size;
  return { scale, x: -left * scale, y: -top * scale };
}

export function moveView(view: Box, by: ScreenShare, pageHeight: number): Box {
  const { left, top, size } = view;
  return onPage({ left: left + by.x * size, top: top + by.y * size, size }, pageHeight);
}

export function zoomView(view: Box, by: number, around: ScreenShare, pageHeight: number): Box {
  const closest = Math.min(CLOSEST, view.size);
  const size = Math.min(Math.max(view.size / by, closest), Math.max(SCREEN, pageHeight));
  const left = view.left + around.x * (view.size - size);
  const top = view.top + around.y * (view.size - size);
  return onPage({ left, top, size }, pageHeight);
}

function onPage({ left, top, size }: Box, pageHeight: number): Box {
  return fitted({ left, top, width: size, height: size }, Math.max(SCREEN, pageHeight));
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
