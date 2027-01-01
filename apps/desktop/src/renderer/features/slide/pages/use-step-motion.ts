import { cameraTransform, type Keyframe, stepMove } from "@present/core";
import { type RefObject, useEffect, useRef } from "react";

import { type PageLayouts, watchPageLayouts } from "./page-layouts";
import type { PageTransitionPlayer } from "./page-transition";
import { cutTo, playStep } from "./step-motion";

// Without `from`, a step plays from the one on screen. With `from: null`, it shows at once.
export type PageCue = { step: number; from?: number | null };

type StepMotion = {
  frames: Keyframe[];
  cue: PageCue | null;
  plain: RefObject<HTMLElement | null>;
  picture: RefObject<HTMLImageElement | null>;
  pageTransition: RefObject<PageTransitionPlayer | null>;
};

export function useStepMotion({ frames, cue, plain, picture, pageTransition }: StepMotion) {
  const layouts = useRef<PageLayouts>(null);
  const played = useRef<PageCue>(null);
  const shownStep = useRef<number | null>(null);
  const settled = useRef<{ step: number; height: number } | null>(null);

  useEffect(() => {
    const watch = watchPageLayouts();
    layouts.current = watch;
    const off = watch.on((layout) => {
      const shown = settled.current;
      const frame = shown && frames[shown.step];
      if (!shown || frame?.page !== layout.page || layout.height === shown.height) return;
      settled.current = { step: shown.step, height: layout.height };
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
    if (cue === null) void window.api.showPage(null);
    else if (layouts.current && plain.current && picture.current && pageTransition.current) {
      const watch = layouts.current;
      const stage = {
        plain: plain.current,
        picture: picture.current,
        pageTransition: pageTransition.current,
        layouts: watch,
        signal,
      };
      const { step } = cue;
      const pageAt = (at: number | null) => (at === null ? null : (frames[at]?.page ?? null));
      const shown = shownStep.current;
      const asked = cue.from === undefined ? shown : cue.from;
      const from = cue === played.current || asked === step ? null : asked;
      const interrupted = from !== null && from === shown && settled.current === null;
      played.current = cue;
      shownStep.current = step;
      settled.current = null;

      const play = async () => {
        if (from !== null && from !== shown) {
          await cutTo({ ...stage, page: pageAt(from), move: stepMove(frames, null, from, false) });
          if (signal.aborted) return;
        }
        const height = await playStep({
          ...stage,
          leaving: pageAt(from),
          page: pageAt(step),
          move: stepMove(frames, from, step, interrupted),
        });
        if (height === null || signal.aborted) return;
        settled.current = { step, height };
        watch.replay();
      };
      void play();
    }
    return () => controller.abort();
  }, [frames, cue, plain, picture, pageTransition]);
}
