import { t } from "@shared/i18n/messages";
import { app, dialog } from "electron";

import { openFigure, openNewFigure } from "../authoring/authoring-window";
import { FIGURE_EXTENSION, isFigurePath } from "./file-path";

const OPEN = 0;
const NEW_FIGURE = 1;
const QUIT = 2;

export async function chooseAndOpenFile() {
  const path = await chooseFile();
  if (path !== null) await openFigure(path);
}

export async function launchWithoutFile(): Promise<void> {
  const { response } = await dialog.showMessageBox({
    message: t("OpenFile.launch.title"),
    buttons: [t("OpenFile.launch.open"), t("OpenFile.launch.newFigure"), t("OpenFile.launch.quit")],
    defaultId: OPEN,
    cancelId: QUIT,
  });
  if (response === QUIT) app.quit();
  else if (response === NEW_FIGURE) openNewFigure();
  else {
    const path = await chooseFile();
    if (path === null || !(await openFigure(path))) await launchWithoutFile();
  }
}

async function chooseFile(): Promise<string | null> {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: t("Authoring.file.figures"), extensions: [FIGURE_EXTENSION] }],
  });
  const [path] = filePaths;
  return !canceled && path && isFigurePath(path) ? path : null;
}
