import { figureReloadedChannel } from "@shared/features/authoring/ipc";
import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import { readFigure, watchFigure } from "./figure.service";
import { inTurn, isEdited, nameOf, type OpenFigure, setText } from "./open-figures";

const KEEP_MINE = 0;
const USE_DISK = 1;

export function followDisk(figure: OpenFigure, path: string) {
  figure.stopWatching = watchFigure(path, () => void inTurn(figure, () => checkDisk(figure)));
}

export async function checkDisk(figure: OpenFigure): Promise<boolean> {
  if (figure.path === null || figure.window.isDestroyed()) return true;
  const changed = await readFigure(figure.path);
  if (!changed.ok && changed.missing) setText(figure, { diskText: null });
  if (!changed.ok) return changed.missing;
  if (changed.text === figure.diskText) return true;

  const isSame = !isEdited(figure) || changed.text === figure.text;
  const useDisk = isSame || (await askToUseDisk(figure));
  const latest = isSame ? changed : await readFigure(figure.path);
  const diskText = latest.ok ? latest.text : changed.text;
  setText(figure, useDisk ? { text: diskText, diskText } : { diskText });
  if (useDisk && !figure.window.isDestroyed()) {
    figure.window.webContents.send(figureReloadedChannel, diskText);
  }
  return latest.ok || latest.missing;
}

async function askToUseDisk(figure: OpenFigure): Promise<boolean> {
  const { response } = await dialog.showMessageBox(figure.window, {
    type: "warning",
    message: t("Authoring.file.changedOnDisk", { name: nameOf(figure) }),
    detail: t("Authoring.file.changedOnDiskDetail"),
    buttons: [t("Authoring.file.keepMine"), t("Authoring.file.useDisk")],
    defaultId: KEEP_MINE,
    cancelId: KEEP_MINE,
  });
  return response === USE_DISK;
}
