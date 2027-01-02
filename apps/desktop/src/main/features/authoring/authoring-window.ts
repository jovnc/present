import { t } from "@shared/i18n/messages";
import { BaseWindow, dialog, nativeTheme } from "electron";

import { addAppView } from "../../lib/app-view";
import { hostImages } from "../images/image-hosts";
import { addPageLayer } from "../presenting/page-layer";
import { closeFigure } from "./close-figure";
import { findPageOf, pagesAfter } from "./figure-pages";
import { readFigure } from "./figure.service";
import {
  bringToFront,
  figureAt,
  isEdited,
  nameOf,
  type OpenFigure,
  openFigures,
} from "./open-figures";
import { setPath } from "./save-figure";

const LIGHT = "#ffffff";
const DARK = "#0a0a0a";

export async function openFigure(path: string): Promise<boolean> {
  const alreadyOpen = figureAt(path);
  if (alreadyOpen) {
    bringToFront(alreadyOpen);
    return true;
  }
  const figure = await readFigure(path);
  if (!figure.ok && !figure.missing) {
    await dialog.showMessageBox({
      type: "error",
      message: t("Figure.errors.title"),
      detail: t("Figure.errors.fileUnreadable"),
    });
    return false;
  }
  openWindow(path, figure.ok ? figure.text : null);
  return true;
}

export function openNewFigure() {
  openWindow(null, null);
}

function openWindow(path: string | null, diskText: string | null) {
  const window = new BaseWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? DARK : LIGHT,
    title: nameOf({ path }),
  });
  const contents = addAppView(
    window,
    "/authoring",
    hostImages(window, () => figure),
  );
  const text = diskText ?? "";
  const figure: OpenFigure = {
    window,
    contents,
    path: null,
    images: new Map(),
    savedImages: new Set(),
    pageFolder: null,
    text,
    pages: pagesAfter(text, []),
    diskText,
    askingToClose: false,
    lastTask: Promise.resolve(),
    stopWatching: () => {},
  };
  openFigures.add(figure);
  if (path !== null) setPath(figure, path);

  addPageLayer(window, contents, (page) => findPageOf(figure, page));
  window.on("close", (event) => {
    if (!isEdited(figure)) return;
    event.preventDefault();
    void closeFigure(figure);
  });
  window.on("closed", () => {
    figure.stopWatching();
    openFigures.delete(figure);
  });
}
