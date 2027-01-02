import { type Presenting, type PresentingInput, Screen } from "@present/core";
import { type ReactNode, useEffect } from "react";

import { EndScreen } from "./end-screen";
import { ExitPrompt } from "./exit-prompt";
import { usePresentingInput } from "./hooks/use-presenting-input";

type PresentingStageProps = {
  state: Presenting;
  onInput: (input: PresentingInput) => void;
  children: ReactNode;
};

export function PresentingStage({ state, onInput, children }: PresentingStageProps) {
  const { position, askingToExit } = state;

  usePresentingInput(onInput);
  useEffect(() => {
    if (position === Screen.Closed) void window.api.closePresenting();
  }, [position]);

  return (
    <div className="fixed inset-0 cursor-default select-none">
      {children}
      <EndScreen shown={position === Screen.End} />
      <ExitPrompt shown={askingToExit} />
    </div>
  );
}
