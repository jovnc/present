import { basename, resolve } from "node:path";

import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import { openPresentationWindow } from "../presenting/presentation-window";
import { describeIssue, readConfig } from "./config.service";

const CONFIG_FILE = /\.ya?ml$/i;

export function configPathFromArgs(args: string[]): string | null {
  const path = args.slice(1).find((arg) => CONFIG_FILE.test(arg));
  return path ? resolve(path) : null;
}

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
  openPresentationWindow(result.presentation, basename(path));
  return true;
}

export async function chooseAndOpenConfig(): Promise<boolean> {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: t("Config.openDialog.presentations"), extensions: ["yaml", "yml"] }],
  });
  const [path] = filePaths;
  return !canceled && path !== undefined && openConfig(path);
}
