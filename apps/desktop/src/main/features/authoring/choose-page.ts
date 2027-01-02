import { dirname } from "node:path";

import type { NamedPage } from "@shared/features/authoring/ipc";
import { t } from "@shared/i18n/messages";
import { dialog, type WebContents } from "electron";

import { pageNameOf } from "../presenting/page-files";
import { folderOf } from "./figure-pages";
import { figureFrom, type OpenFigure } from "./open-figures";

export async function choosePage(sender: WebContents): Promise<NamedPage | null> {
  const figure = figureFrom(sender);
  const folder = folderOf(figure);
  const { canceled, filePaths } = await dialog.showOpenDialog(figure.window, {
    ...(folder !== null && { defaultPath: folder }),
    filters: [{ name: t("Authoring.webPage.files"), extensions: ["html", "htm"] }],
    properties: ["openFile"],
  });
  const [path] = filePaths;
  return canceled || path === undefined ? null : nameFor(figure, path);
}

export function namePage(path: string, sender: WebContents): Promise<NamedPage> {
  return nameFor(figureFrom(sender), path);
}

function nameFor(figure: OpenFigure, path: string): Promise<NamedPage> {
  const folder = folderOf(figure) ?? dirname(path);
  if (figure.path === null) figure.pageFolder = folder;
  return pageNameOf(path, folder);
}
