import { blankFigure, type Figure, type FigureError, runFigure } from "@present/figure";
import { useState } from "react";

import { measureText } from "./drawing/measure-text";

type Running = { figure: Figure; error: FigureError | null };

export function useFigure(text: string): Running {
  const [running] = useState(() => runAfter(blankFigure(measureText), text));
  return running;
}

function runAfter(lastGood: Figure, text: string): Running {
  const result = runFigure(text, measureText);
  return result.ok
    ? { figure: result.figure, error: null }
    : { figure: lastGood, error: result.error };
}
