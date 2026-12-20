import {
  CameraEntrance,
  cameraMotion,
  type CameraShot,
  type CameraTransform,
  cameraTransform,
  cameraView,
  type Keyframe,
} from "@present/core";
import { type RefObject, useEffect, useRef, useState } from "react";

import type { PageLayout } from "#shared/features/presentation.contract";

const GLIDE_MS = 600;
const FADE_MS = 300;
const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

export function useCamera(
  frames: Keyframe[],
  index: number | null,
  picture: RefObject<HTMLImageElement | null>,
) {
  const [layout, setLayout] = useState<PageLayout | null>(null);
  const shownIndex = useRef<number | null>(null);
  const moveCount = useRef(0);
  const page = index === null ? null : (frames[index]?.page ?? null);
  const pageLayout = layout?.page === page ? layout : null;

  useEffect(() => window.api.onPageLayout(setLayout), []);
  useEffect(() => {
    if (index === null || pageLayout === null) return;
    const from = shownIndex.current === index ? null : shownIndex.current;
    shownIndex.current = index;
    const move = ++moveCount.current;
    const { start, to, entrance } = cameraMotion(frames, from, index);
    const transformOf = (shot: CameraShot) => cameraTransform(cameraView(shot, pageLayout.height));
    if (start) void window.api.moveCamera(transformOf(start), 0);
    if (entrance === CameraEntrance.Fade && picture.current) {
      void fade(picture.current, transformOf(to), () => move !== moveCount.current);
    } else {
      void window.api.moveCamera(transformOf(to), entrance === CameraEntrance.Glide ? GLIDE_MS : 0);
    }
  }, [frames, index, pageLayout, picture]);
}

async function fade(
  picture: HTMLImageElement,
  transform: CameraTransform,
  superseded: () => boolean,
) {
  const src = await window.api.capturePage();
  if (superseded()) return;
  picture.src = src;
  await picture.decode().catch(() => undefined);
  if (!superseded()) {
    picture.style.transition = "none";
    picture.style.opacity = "1";
    await nextPaint();
    if (!superseded()) {
      await window.api.moveCamera(transform, 0);
      await nextPaint();
    }
  }
  if (picture.src !== src) return;
  picture.style.transition = `opacity ${FADE_MS}ms ${EASING}`;
  picture.style.opacity = "0";
}

function nextPaint() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}
