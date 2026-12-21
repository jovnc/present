import {
  CameraEntrance,
  cameraMotion,
  type CameraShot,
  cameraTransform,
  cameraView,
  type Keyframe,
} from "@present/core";
import { useEffect, useRef, useState } from "react";

import type { PageLayout } from "#shared/features/presentation.contract";

const DURATIONS_MS: Record<CameraEntrance, number> = {
  [CameraEntrance.Glide]: 600,
  [CameraEntrance.Fade]: 0,
  [CameraEntrance.Appear]: 0,
};

export function useCamera(frames: Keyframe[], index: number | null) {
  const [layout, setLayout] = useState<PageLayout | null>(null);
  const shownIndex = useRef<number | null>(null);
  const page = index === null ? null : (frames[index]?.page ?? null);
  const pageLayout = layout?.page === page ? layout : null;

  useEffect(() => window.api.onPageLayout(setLayout), []);
  useEffect(() => {
    if (index === null || pageLayout === null) return;
    const from = shownIndex.current === index ? null : shownIndex.current;
    shownIndex.current = index;
    const motion = cameraMotion(frames, from, index);
    if (motion.start) move(motion.start, pageLayout.height, CameraEntrance.Appear);
    move(motion.to, pageLayout.height, motion.entrance);
  }, [frames, index, pageLayout]);
}

function move(shot: CameraShot, pageHeight: number, entrance: CameraEntrance) {
  const transform = cameraTransform(cameraView(shot, pageHeight));
  void window.api.moveCamera(transform, DURATIONS_MS[entrance]);
}
