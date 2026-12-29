import { join } from "node:path";

import { t } from "@shared/i18n/messages";
import { BrowserWindow, dialog, nativeTheme } from "electron";

import { rendererUrl } from "../../lib/renderer-url";
import { closeFigure } from "./close-figure";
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
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? DARK : LIGHT,
    title: nameOf({ path }),
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  const figure: OpenFigure = {
    window,
    path: null,
    text: diskText ?? "",
    diskText,
    askingToClose: false,
    lastTask: Promise.resolve(),
    stopWatching: () => {},
  };
  openFigures.add(figure);
  if (path !== null) setPath(figure, path);

  window.on("page-title-updated", (event) => event.preventDefault());
  window.once("ready-to-show", () => window.show());
  window.on("close", (event) => {
    if (!isEdited(figure)) return;
    event.preventDefault();
    void closeFigure(figure);
  });
  window.on("closed", () => {
    figure.stopWatching();
    openFigures.delete(figure);
  });

  void window.loadURL(`${rendererUrl()}#/authoring`);
}
