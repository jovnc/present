import { useLayoutEffect, useRef } from "react";
import { flushSync } from "react-dom";

// For use after waiting: runs the newest `act`, and has its changes on screen before the next one runs.
export function useLatest<Args extends unknown[]>(act: (...args: Args) => void) {
  const latest = useRef(act);
  useLayoutEffect(() => {
    latest.current = act;
  });
  return (...args: Args) => flushSync(() => latest.current(...args));
}
