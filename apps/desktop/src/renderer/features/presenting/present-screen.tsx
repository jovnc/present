import {
  type Keyframe,
  keyframes,
  type Position,
  type Presentation,
  present,
  Screen,
  startPresenting,
} from "@present/core";
import { useEffect, useLayoutEffect, useMemo, useReducer, useState } from "react";

import { EndScreen } from "./end-screen";
import { ExitPrompt } from "./exit-prompt";
import { usePresentingInput } from "./use-presenting-input";

export function PresentScreen() {
  const [presentation, setPresentation] = useState<Presentation>();

  useLayoutEffect(() => {
    document.body.classList.add("bg-transparent");
    return () => document.body.classList.remove("bg-transparent");
  }, []);
  useEffect(() => {
    void window.api.getPresentation().then(setPresentation);
  }, []);

  return presentation ? <Presenter presentation={presentation} /> : null;
}

function Presenter({ presentation }: { presentation: Presentation }) {
  const frames = useMemo(() => keyframes(presentation.steps), [presentation]);
  const [state, dispatch] = useReducer(present, presentation.steps.length, startPresenting);
  const page = pageAt(frames, state.position);

  usePresentingInput(dispatch);
  useEffect(() => {
    void window.api.showPage(page);
  }, [page]);
  useEffect(() => {
    if (state.position === Screen.Closed) void window.api.closePresentation();
  }, [state.position]);

  return (
    <div className="fixed inset-0 cursor-default select-none">
      {page === null && <div className="absolute inset-0 bg-white" />}
      <EndScreen shown={state.position === Screen.End} />
      <ExitPrompt shown={state.askingToExit} />
    </div>
  );
}

function pageAt(frames: Keyframe[], position: Position): string | null {
  const frame = typeof position === "number" ? frames[position] : frames.at(-1);
  return frame?.page ?? null;
}
