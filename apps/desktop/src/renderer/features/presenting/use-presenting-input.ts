import { PresentingInput } from "@present/core";
import { useEffect } from "react";

const KEYS: Record<string, PresentingInput> = {
  ArrowRight: PresentingInput.Next,
  ArrowDown: PresentingInput.Next,
  " ": PresentingInput.Next,
  PageDown: PresentingInput.Next,
  Enter: PresentingInput.Next,
  ArrowLeft: PresentingInput.Back,
  ArrowUp: PresentingInput.Back,
  PageUp: PresentingInput.Back,
  Escape: PresentingInput.Escape,
};

export function usePresentingInput(dispatch: (input: PresentingInput) => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const input = KEYS[event.key];
      if (!input || event.repeat) return;
      event.preventDefault();
      dispatch(input);
    };
    const onClick = (event: MouseEvent) => {
      if (event.button === 0) dispatch(PresentingInput.Next);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("click", onClick);
    };
  }, [dispatch]);
}
