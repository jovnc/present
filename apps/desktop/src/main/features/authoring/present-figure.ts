import type { WebContents } from "electron";

import { openPresentingWindow } from "../presenting/presenting-window";
import { findPageOf } from "./figure-pages";
import { bringToFront, figureFrom, nameOf, openFigures } from "./open-figures";

export function presentFigure(step: number, sender: WebContents) {
  const figure = figureFrom(sender);
  const { text, path, pages, images } = figure;
  openPresentingWindow({
    text,
    step,
    title: nameOf(figure),
    images: { path, images },
    findPage: (page) => findPageOf({ path, pages }, page),
    onClosed: () => {
      if (openFigures.has(figure)) bringToFront(figure);
    },
  });
}
