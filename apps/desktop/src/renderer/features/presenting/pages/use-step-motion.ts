import { cameraTransform, type Keyframe, stepMove } from "@present/core";
import { type RefObject, useEffect, useRef } from "react";

import { type PageLayouts, watchPageLayouts } from "./page-layouts";
import type { PageTransitionPlayer } from "./page-transition";
import { playStep } from "./step-motion";

type StepMotion = {
  frames: Keyframe[];
  index: number | null;
  picture: RefObject<HTMLImageElement | null>;
  pageTransition: RefObject<PageTransitionPlayer | null>;
};

export function useStepMotion({ frames, index, picture, pageTransition }: StepMotion) {
  const layouts = useRef<PageLayouts>(null);
  const shownIndex = useRef<number | null>(null);
  const settled = useRef<{ index: number; height: number } | null>(null);

  useEffect(() => {
    const watch = watchPageLayouts();
    layouts.current = watch;
    const off = watch.on((layout) => {
      const shown = settled.current;
      const frame = shown && frames[shown.index];
      if (!shown || frame?.page !== layout.page || layout.height === shown.height) return;
      settled.current = { index: shown.index, height: layout.height };
      void window.api.moveCamera(cameraTransform(frame.camera, layout.height), 0);
    });
    return () => {
      off();
      watch.stop();
    };
  }, [frames]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    if (index === null) void window.api.showPage(null);
    else if (layouts.current && picture.current && pageTransition.current) {
      const watch = layouts.current;
      const from = shownIndex.current === index ? null : shownIndex.current;
      const interrupted = from !== null && settled.current === null;
      shownIndex.current = index;
      settled.current = null;
      void playStep({
        page: frames[index]?.page ?? null,
        move: stepMove(frames, from, index, interrupted),
        picture: picture.current,
        pageTransition: pageTransition.current,
        layouts: watch,
        signal,
      }).then((height) => {
        if (height === null || signal.aborted) return;
        settled.current = { index, height };
        watch.replay();
      });
    }
    return () => controller.abort();
  }, [frames, index, picture, pageTransition]);
}
