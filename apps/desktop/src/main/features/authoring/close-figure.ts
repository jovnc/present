import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import {
  bringToFront,
  inTurn,
  isEdited,
  nameOf,
  type OpenFigure,
  openFigures,
} from "./open-figures";
import { saveFigure } from "./save-figure";

const SAVE = 0;
const DONT_SAVE = 1;
const CANCEL = 2;

export function hasEditedFigures(): boolean {
  return [...openFigures].some(isEdited);
}

export async function closeEditedFigures(): Promise<boolean> {
  for (const figure of openFigures) {
    if (isEdited(figure) && !(await closeFigure(figure))) return false;
  }
  return true;
}

export async function closeFigure(figure: OpenFigure): Promise<boolean> {
  if (figure.askingToClose) return false;
  figure.askingToClose = true;
  const answer = await inTurn(figure, () => askToSave(figure)).finally(() => {
    figure.askingToClose = false;
  });
  if (answer === CANCEL) return false;
  if (answer === SAVE && (!(await saveFigure(figure)) || isEdited(figure))) return false;
  figure.window.destroy();
  return true;
}

async function askToSave(figure: OpenFigure): Promise<number> {
  if (!isEdited(figure)) return DONT_SAVE;
  bringToFront(figure);
  const { response } = await dialog.showMessageBox(figure.window, {
    type: "warning",
    message: t("Authoring.file.saveChanges", { name: nameOf(figure) }),
    detail: t("Authoring.file.saveChangesDetail"),
    buttons: [t("Authoring.file.save"), t("Authoring.file.dontSave"), t("Authoring.file.cancel")],
    defaultId: SAVE,
    cancelId: CANCEL,
  });
  return response;
}
