import { PresentedKind } from "@shared/features/presenting/ipc";
import type { WebContents } from "electron";

import { openPresentingWindow } from "../presenting/presenting-window";
import { bringToFront, figureFrom, nameOf, openFigures } from "./open-figures";

export function presentFigure(sender: WebContents) {
  const figure = figureFrom(sender);
  openPresentingWindow({ kind: PresentedKind.Figure, text: figure.text }, nameOf(figure), () => {
    if (openFigures.has(figure)) bringToFront(figure);
  });
}
