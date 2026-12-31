import { basename } from "node:path";

import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import { openPresentingWindow } from "../presenting/presenting-window";
import { describeIssue, readConfig } from "./config.service";

export async function openConfig(path: string): Promise<boolean> {
  const result = await readConfig(path);
  if (!result.ok) {
    await dialog.showMessageBox({
      type: "error",
      message: t("Config.errors.title"),
      detail: result.issues.map(describeIssue).join("\n"),
    });
    return false;
  }
  openPresentingWindow(result.presentation, basename(path));
  return true;
}
