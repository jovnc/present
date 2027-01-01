import { CameraEntrance, type CameraTransform } from "@present/core";
import { CAMERA_EASING } from "@shared/features/presenting/constants";

import { nextPaint } from "./timing";

export const GLIDE_MS = 600;
export const FADE_MS = 300;

export async function playCamera(
  entrance: CameraEntrance,
  transform: CameraTransform,
  picture: HTMLImageElement,
  signal: AbortSignal,
): Promise<void> {
  switch (entrance) {
    case CameraEntrance.Appear:
      await window.api.moveCamera(transform, 0);
      break;
    case CameraEntrance.Glide:
      await window.api.moveCamera(transform, GLIDE_MS);
      break;
    case CameraEntrance.Fade:
      await fade(transform, picture, signal);
      break;
  }
}

async function fade(transform: CameraTransform, picture: HTMLImageElement, signal: AbortSignal) {
  const src = await window.api.capturePage();
  if (signal.aborted) return;
  if (src === null) {
    await window.api.moveCamera(transform, 0);
    return;
  }
  picture.src = src;
  await picture.decode().catch(() => undefined);
  if (!signal.aborted) {
    picture.style.transition = "none";
    picture.style.opacity = "1";
    await nextPaint();
    if (!signal.aborted) {
      await window.api.moveCamera(transform, 0);
      await nextPaint();
    }
  }
  if (picture.src !== src) return;
  picture.style.transition = `opacity ${FADE_MS}ms ${CAMERA_EASING}`;
  picture.style.opacity = "0";
}
