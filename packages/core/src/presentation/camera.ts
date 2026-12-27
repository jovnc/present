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

export const CAMERA_TOP: CameraShot = { keyword: CameraKeyword.Top };
