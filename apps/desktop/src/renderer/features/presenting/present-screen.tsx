import {
  keyframes,
  type Position,
  type Presentation,
  present,
  Screen,
  startPresenting,
} from "@present/core";
import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from "react";

import { EndScreen } from "./end-screen";
import { ExitPrompt } from "./exit-prompt";
import { useCamera } from "./use-camera";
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
  const index = frameIndex(state.position, frames.length);
  const page = index === null ? null : (frames[index]?.page ?? null);
  const picture = useRef<HTMLImageElement>(null);

  usePresentingInput(dispatch);
  useCamera(frames, index, picture);
  useEffect(() => {
    void window.api.showPage(page);
  }, [page]);
  useEffect(() => {
    if (state.position === Screen.Closed) void window.api.closePresentation();
  }, [state.position]);

  return (
    <div className="fixed inset-0 cursor-default select-none">
      {page === null && <div className="absolute inset-0 bg-white" />}
      <img
        ref={picture}
        alt=""
        className="pointer-events-none absolute inset-0 size-full opacity-0"
      />
      <EndScreen shown={state.position === Screen.End} />
      <ExitPrompt shown={state.askingToExit} />
    </div>
  );
}

function frameIndex(position: Position, frameCount: number): number | null {
  if (typeof position === "number") return position;
  return frameCount > 0 ? frameCount - 1 : null;
}
