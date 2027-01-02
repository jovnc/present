import { join } from "node:path";

import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import { ImageTaken } from "../images/figure-images";
import { retryPage } from "../presenting/page-layer";
import { checkDisk, followDisk } from "./disk-changes";
import { writeFigure } from "./figure.service";
import { inTurn, nameOf, type OpenFigure, setText } from "./open-figures";

export function saveFigure(figure: OpenFigure): Promise<boolean> {
  return inTurn(figure, async () => {
    const canReplace = await checkDisk(figure);
    return !figure.window.isDestroyed() && write(figure, canReplace);
  });
}

async function write(figure: OpenFigure, canReplace: boolean): Promise<boolean> {
  const path = figure.path ?? (await choosePath(figure));
  if (path === null) return false;
  if (!canReplace) return refuse(figure, path, t("Authoring.file.cannotReplaceDetail"));
  const { text } = figure;
  try {
    await writeFigure(path, text, figure);
  } catch (error) {
    const detail =
      error instanceof ImageTaken
        ? t("Authoring.file.imageTaken", { name: error.image })
        : t("Authoring.file.cannotSaveDetail");
    return refuse(figure, path, detail);
  }
  setText(figure, { diskText: text });
  if (figure.path === null) setPath(figure, path);
  return true;
}

async function refuse(figure: OpenFigure, path: string, detail: string): Promise<boolean> {
  await dialog.showMessageBox(figure.window, {
    type: "error",
    message: t("Authoring.file.cannotSave", { name: nameOf({ path }) }),
    detail,
  });
  return false;
}

export function setPath(figure: OpenFigure, path: string) {
  figure.path = path;
  figure.window.setTitle(nameOf(figure));
  if (process.platform === "darwin") figure.window.setRepresentedFilename(path);
  followDisk(figure, path);
  retryPage(figure.contents);
}

async function choosePath(figure: OpenFigure): Promise<string | null> {
  const { canceled, filePath } = await dialog.showSaveDialog(figure.window, {
    defaultPath: join(figure.pageFolder ?? "", `${nameOf(figure)}.figure`),
    filters: [{ name: t("Authoring.file.figures"), extensions: ["figure"] }],
    properties: ["createDirectory", "showOverwriteConfirmation"],
  });
  return canceled ? null : filePath;
}
