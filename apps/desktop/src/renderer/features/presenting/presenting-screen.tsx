import { frameIndex, keyframes, type Presentation, present, startPresenting } from "@present/core";
import { type Presented, PresentedKind } from "@shared/features/presenting/ipc";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";

import { FigureView } from "./figure-view";
import type { PageTransitionPlayer } from "./page-transition";
import { PageTransitionLayer } from "./page-transition-layer";
import { PresentingStage } from "./presenting-stage";
import { useStepMotion } from "./use-step-motion";

export function PresentingScreen() {
  const [presented, setPresented] = useState<Presented>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresented().then(setPresented);
  }, []);

  switch (presented?.kind) {
    case PresentedKind.Pages:
      return <PagesView presentation={presented.presentation} />;
    case PresentedKind.Figure:
      return <FigureView text={presented.text} />;
    case undefined:
      return null;
  }
}

function PagesView({ presentation }: { presentation: Presentation }) {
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
