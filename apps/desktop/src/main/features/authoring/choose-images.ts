import { dirname } from "node:path";

import type { AddedImage } from "@shared/features/authoring/ipc";
import { t } from "@shared/i18n/messages";
import { dialog, type WebContents } from "electron";

import { chooseImage } from "../images/figure-images";
import { figureFrom } from "./open-figures";

export async function chooseImages(sender: WebContents): Promise<readonly AddedImage[]> {
  const figure = figureFrom(sender);
  const { canceled, filePaths } = await dialog.showOpenDialog(figure.window, {
    ...(figure.path && { defaultPath: dirname(figure.path) }),
    filters: [
      {
        name: t("Authoring.file.pictures"),
        extensions: ["png", "jpg", "jpeg", "gif", "webp", "svg"],
      },
    ],
    properties: ["openFile", "multiSelections"],
  });
  if (canceled) return [];
  const results: AddedImage[] = [];
  for (const path of filePaths) results.push(await chooseImage(figure, path));
  return results;
}
