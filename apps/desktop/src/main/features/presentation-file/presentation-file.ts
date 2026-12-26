import { basename, resolve } from "node:path";

import { t } from "@shared/i18n/messages";
import { dialog } from "electron";

import { openPresentationWindow } from "../presenting/presentation-window";
import { describeIssue } from "./describe-issue";
import { readPresentation } from "./presentation-file.service";

const PRESENTATION_FILE = /\.ya?ml$/i;

export function presentationPathFromArgs(args: string[]): string | null {
  const path = args.slice(1).find((arg) => PRESENTATION_FILE.test(arg));
  return path ? resolve(path) : null;
}

export async function openPresentationFile(path: string): Promise<boolean> {
  const result = await readPresentation(path);
  if (!result.ok) {
    await dialog.showMessageBox({
      type: "error",
      message: t("FileErrors.title"),
      detail: result.issues.map(describeIssue).join("\n"),
    });
    return false;
  }
  openPresentationWindow(result.presentation, basename(path));
  return true;
}

export async function chooseAndOpenPresentationFile(): Promise<boolean> {
  const { canceled, filePaths } = await dialog.showOpenDialog({
    properties: ["openFile"],
    filters: [{ name: t("OpenDialog.presentations"), extensions: ["yaml", "yml"] }],
  });
  const [path] = filePaths;
  return !canceled && path !== undefined && openPresentationFile(path);
}
