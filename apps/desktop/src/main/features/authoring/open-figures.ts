import { basename } from "node:path";

import { t } from "@shared/i18n/messages";
import type { BrowserWindow, WebContents } from "electron";

export type OpenFigure = { window: BrowserWindow; path: string | null; text: string };

export const openFigures = new Set<OpenFigure>();

export function currentFigure(sender: WebContents): string {
  return figureFrom(sender).text;
}

export function figureIn(windowId: number | undefined): OpenFigure | undefined {
  return [...openFigures].find(({ window }) => window.id === windowId);
}

export function figureAt(path: string): OpenFigure | undefined {
  return [...openFigures].find((figure) => figure.path === path);
}

export function nameOf({ path }: Pick<OpenFigure, "path">): string {
  return path === null ? t("Authoring.file.untitled") : basename(path);
}

export function bringToFront({ window }: OpenFigure) {
  if (window.isMinimized()) window.restore();
  window.focus();
}

function figureFrom(sender: WebContents): OpenFigure {
  const figure = [...openFigures].find(({ window }) => window.webContents === sender);
  if (!figure) throw new Error("No figure is open in this window");
  return figure;
}
