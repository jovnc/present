import {
  frameIndex,
  keyframes,
  type Presentation,
  present,
  Screen,
  startPresenting,
} from "@present/core";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";

import { EndScreen } from "./end-screen";
import { ExitPrompt } from "./exit-prompt";
import type { PageTransitionPlayer } from "./page-transition";
import { PageTransitionLayer } from "./page-transition-layer";
import { usePresentingInput } from "./use-presenting-input";
import { useStepMotion } from "./use-step-motion";

export function PresentingScreen() {
  const [presentation, setPresentation] = useState<Presentation>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresentation().then(setPresentation);
  }, []);

  return presentation ? <PresentingView presentation={presentation} /> : null;
}

function PresentingView({ presentation }: { presentation: Presentation }) {
  const frames = useMemo(() => keyframes(presentation.steps), [presentation]);
  const [state, dispatch] = useReducer(present, presentation.steps.length, startPresenting);
  const index = frameIndex(state.position, frames.length);
  const page = index === null ? null : (frames[index]?.page ?? null);
  const picture = useRef<HTMLImageElement>(null);
  const pageTransition = useRef<PageTransitionPlayer>(null);

  usePresentingInput(dispatch);
  useStepMotion({ frames, index, picture, pageTransition });
  useEffect(() => {
    if (state.position === Screen.Closed) void window.api.closePresenting();
  }, [state.position]);

  return (
    <div className="fixed inset-0 cursor-default select-none">
      {page === null && <div className="absolute inset-0 bg-white" />}
      <img
        ref={picture}
        alt=""
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />
      <PageTransitionLayer ref={pageTransition} />
      <EndScreen shown={state.position === Screen.End} />
      <ExitPrompt shown={state.askingToExit} />
    </div>
  );
}
