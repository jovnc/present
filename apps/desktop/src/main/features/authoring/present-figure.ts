import { PresentedKind } from "@shared/features/presenting/ipc";
import type { WebContents } from "electron";

import { openPresentingWindow } from "../presenting/presenting-window";
import { findPageOf } from "./figure-pages";
import { bringToFront, figureFrom, nameOf, openFigures } from "./open-figures";

export function presentFigure(sender: WebContents) {
  const figure = figureFrom(sender);
  const { text, path, pages } = figure;
  openPresentingWindow({
    presented: { kind: PresentedKind.Figure, text },
    title: nameOf(figure),
    findPage: (page) => findPageOf({ path, pages }, page),
    onClosed: () => {
      if (openFigures.has(figure)) bringToFront(figure);
    },
  });
}
