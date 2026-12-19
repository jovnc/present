export const CANVAS_WIDTH = 1920;
export const CANVAS_HEIGHT = 1080;

export const CAMERA_KEYWORDS = ["top", "bottom", "out"] as const;
export type CameraKeyword = (typeof CAMERA_KEYWORDS)[number];

export type CameraEffect = "glide" | "fade" | "appear";

export const CAMERA_EFFECT_MS: Record<CameraEffect, number> = { glide: 600, fade: 300, appear: 0 };
export const CAMERA_EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

export type Area = { left: number; top: number; width: number; height: number };

export type CameraTarget = { to: "area"; area: Area } | { to: CameraKeyword };

export type CameraView = { left: number; top: number; size: number };

export type CameraTransform = { scale: number; x: number; y: number };

export type PageLayout = { height: number };

export const ONE_SCREEN: PageLayout = { height: 100 };

const EDGE_TOLERANCE = 0.06;

export function isCameraKeyword(value: unknown): value is CameraKeyword {
  return CAMERA_KEYWORDS.some((keyword) => keyword === value);
}

export function screensTall(layout: PageLayout): number {
  return Math.max(100, layout.height);
}

export function areaOnCanvas(target: CameraTarget, layout: PageLayout): Area {
  if (target.to === "area") return target.area;
  const firstScreen = { left: 0, top: 0, width: 100, height: 100 };
  const keywordAreas: Record<CameraKeyword, Area> = {
    top: firstScreen,
    bottom: { ...firstScreen, top: screensTall(layout) - 100 },
    out: { ...firstScreen, height: screensTall(layout) },
  };
  return keywordAreas[target.to];
}

export function cameraView(target: CameraTarget, layout: PageLayout): CameraView {
  const area = areaOnCanvas(target, layout);
  const size = Math.max(area.width, area.height, 0.1);
  const pageHeight = screensTall(layout);
  const page = { left: 0, top: 0, width: 100, height: pageHeight };
  const exact = Math.abs(area.width - area.height) < 1e-6 && overlaps(area, page);

  const place = (start: number, length: number, extent: number) => {
    const centered = start + length / 2 - size / 2;
    const fitted = fitWithin(centered, size, extent);
    return exact && Math.abs(centered - fitted) > EDGE_TOLERANCE ? centered : fitted;
  };

  return {
    left: place(area.left, area.width, 100),
    top: place(area.top, area.height, pageHeight),
    size,
  };
}

export function cameraTransform({ left, top, size }: CameraView): CameraTransform {
  const scale = 100 / size;
  return { scale, x: -left * scale, y: -top * scale };
}

export function interpolateTransform(
  from: CameraTransform,
  to: CameraTransform,
  t: number,
): CameraTransform {
  return {
    scale: from.scale + (to.scale - from.scale) * t,
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
  };
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

function overlaps(a: Area, b: Area): boolean {
  return (
    sharedLength(a.left, a.width, b.left, b.width) > EDGE_TOLERANCE &&
    sharedLength(a.top, a.height, b.top, b.height) > EDGE_TOLERANCE
  );
}

function sharedLength(aStart: number, aLength: number, bStart: number, bLength: number): number {
  return Math.min(aStart + aLength, bStart + bLength) - Math.max(aStart, bStart);
}

function fitWithin(start: number, size: number, extent: number): number {
  return size <= extent ? Math.min(Math.max(start, 0), extent - size) : (extent - size) / 2;
}
