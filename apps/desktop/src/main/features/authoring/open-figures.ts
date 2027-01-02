import { basename } from "node:path";

import { t } from "@shared/i18n/messages";
import type { BaseWindow, WebContents } from "electron";

import type { FigureImages } from "../images/figure-images";
import { pagesAfter } from "./figure-pages";

export type OpenFigure = FigureImages & {
  window: BaseWindow;
  contents: WebContents;
  pageFolder: string | null;
  text: string;
  pages: readonly string[];
  diskText: string | null;
  askingToClose: boolean;
  lastTask: Promise<unknown>;
  stopWatching: () => void;
};

export const openFigures = new Set<OpenFigure>();

export function currentFigure(sender: WebContents): string {
  return figureFrom(sender).text;
}

export function changeFigure(text: string, sender: WebContents) {
  setText(figureFrom(sender), { text });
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

export function isEdited({ text, diskText }: OpenFigure): boolean {
  return text !== (diskText ?? "");
}

export function setText(figure: OpenFigure, texts: { text?: string; diskText?: string | null }) {
  Object.assign(figure, texts);
  if (texts.text !== undefined) figure.pages = pagesAfter(texts.text, figure.pages);
  const { window } = figure;
  if (process.platform !== "darwin" || window.isDestroyed()) return;
  window.setDocumentEdited(isEdited(figure));
}

export function bringToFront({ window, contents }: OpenFigure) {
  if (window.isMinimized()) window.restore();
  window.focus();
  contents.focus();
}

export function inTurn<Result>(figure: OpenFigure, task: () => Promise<Result>): Promise<Result> {
  const result = figure.lastTask.then(task);
  figure.lastTask = result.catch(() => undefined);
  return result;
}

export function figureFrom(sender: WebContents): OpenFigure {
  const figure = [...openFigures].find(({ contents }) => contents === sender);
  if (!figure) throw new Error("No figure is open in this window");
  return figure;
}
