import { frameIndex, keyframes, type Presentation, present, startPresenting } from "@present/core";
import { useMemo, useReducer, useRef } from "react";

import { PresentingStage } from "../presenting-stage";
import type { PageTransitionPlayer } from "./page-transition";
import { PageTransitionLayer } from "./page-transition-layer";
import { useStepMotion } from "./use-step-motion";

export function PagesView({ presentation }: { presentation: Presentation }) {
  const frames = useMemo(() => keyframes(presentation.steps), [presentation]);
  const [state, dispatch] = useReducer(present, presentation.steps.length, startPresenting);
  const index = frameIndex(state.position, frames.length);
  const page = index === null ? null : (frames[index]?.page ?? null);
  const picture = useRef<HTMLImageElement>(null);
  const pageTransition = useRef<PageTransitionPlayer>(null);

  useStepMotion({ frames, index, picture, pageTransition });

  return (
    <PresentingStage state={state} onInput={dispatch}>
      {page === null && <div className="absolute inset-0 bg-white" />}
      <img
        ref={picture}
        alt=""
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />
      <PageTransitionLayer ref={pageTransition} />
    </PresentingStage>
  );
}
