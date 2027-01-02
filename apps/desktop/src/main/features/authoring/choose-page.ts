import { basename, dirname } from "node:path";

import type { NamedPage } from "@shared/features/authoring/ipc";
import { t } from "@shared/i18n/messages";
import { dialog, type WebContents } from "electron";

import { pageNameOf } from "../presenting/page-files";
import { figureFrom, type OpenFigure } from "./open-figures";

export async function choosePage(sender: WebContents): Promise<NamedPage | null> {
  const figure = figureFrom(sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(figure.window, {
    ...(figure.path !== null && { defaultPath: dirname(figure.path) }),
    filters: [{ name: t("Authoring.webPage.files"), extensions: ["html", "htm"] }],
    properties: ["openFile"],
  });
  const [path] = filePaths;
  return canceled || path === undefined ? null : nameFor(figure, path);
}

export function namePage(path: string, sender: WebContents): Promise<NamedPage> {
  return nameFor(figureFrom(sender), path);
}

async function nameFor(figure: OpenFigure, path: string): Promise<NamedPage> {
  if (figure.path !== null) return pageNameOf(path, dirname(figure.path));
  figure.pageFolder = dirname(path);
  return { page: basename(path), issue: null };
}
