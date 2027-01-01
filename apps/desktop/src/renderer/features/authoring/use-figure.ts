import { blankFigure, type Figure, type FigureError, runFigure } from "@present/figure";
import { useRef, useState } from "react";

import { measureText } from "@/features/slide/measure-text";

type Running = { text: string; figure: Figure; error: FigureError | null };

export function useFigure(text: string) {
  const [running, setRunning] = useState(() => runAfter(blankFigure(measureText), text));
  const latest = useRef(running);

  const run = (next: string): Running => {
    latest.current = runAfter(latest.current.figure, next);
    setRunning(latest.current);
    return latest.current;
  };
  return { ...running, run };
}

function runAfter(lastGood: Figure, text: string): Running {
  const result = runFigure(text, measureText);
  return result.ok
    ? { text, figure: result.figure, error: null }
    : { text, figure: lastGood, error: result.error };
}
