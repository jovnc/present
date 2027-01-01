import { frameIndex, keyframes, type Presentation, present, startPresenting } from "@present/core";
import { useMemo, useReducer } from "react";

import { PageLayer } from "@/features/slide/pages/page-layer";

import { PresentingStage } from "./presenting-stage";

export function PagesView({ presentation }: { presentation: Presentation }) {
  const frames = useMemo(() => keyframes(presentation.steps), [presentation]);
  const [state, dispatch] = useReducer(present, presentation.steps.length, startPresenting);
  const step = frameIndex(state.position, frames.length);
  const cue = useMemo(() => (step === null ? null : { step }), [step]);

  return (
    <PresentingStage state={state} onInput={dispatch}>
      <PageLayer frames={frames} cue={cue} />
    </PresentingStage>
  );
}
