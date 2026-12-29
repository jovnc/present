import { join } from "node:path";

import { t } from "@shared/i18n/messages";
import { BrowserWindow, dialog, nativeTheme } from "electron";

import { rendererUrl } from "../../lib/renderer-url";
import { readFigure } from "./figure.service";
import { bringToFront, figureAt, nameOf, type OpenFigure, openFigures } from "./open-figures";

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
  openWindow(path, figure.ok ? figure.text : "");
  return true;
}

export function openNewFigure() {
  openWindow(null, "");
}

function openWindow(path: string | null, text: string) {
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
  const figure: OpenFigure = { window, path, text };
  openFigures.add(figure);
  if (path !== null && process.platform === "darwin") window.setRepresentedFilename(path);

  window.on("page-title-updated", (event) => event.preventDefault());
  window.once("ready-to-show", () => window.show());
  window.on("closed", () => openFigures.delete(figure));

  void window.loadURL(`${rendererUrl()}#/authoring`);
}
