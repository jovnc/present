import { join } from "node:path";

import { settingsChangedChannel } from "@shared/features/settings/ipc";
import type { Settings } from "@shared/features/settings/settings";
import { t } from "@shared/i18n/messages";
import { app, BrowserWindow, dialog, nativeTheme } from "electron";

import { readSettings, writeSettings } from "./settings.service";

let settings: Settings;

export function restoreSettings() {
  settings = readSettings(settingsPath());
  nativeTheme.themeSource = settings.theme;
}

export function currentSettings(): Settings {
  return settings;
}

export async function changeSettings(change: Partial<Settings>) {
  const changed = { ...readSettings(settingsPath(), settings), ...change };
  try {
    writeSettings(settingsPath(), changed);
  } catch {
    await dialog.showMessageBox({
      type: "error",
      message: t("Settings.cannotSave"),
      detail: t("Settings.cannotSaveDetail", { path: settingsPath() }),
    });
    return;
  }
  settings = changed;
  nativeTheme.themeSource = settings.theme;
  for (const { webContents } of BrowserWindow.getAllWindows()) {
    webContents.send(settingsChangedChannel, settings);
  }
}

function settingsPath(): string {
  return join(app.getPath("userData"), "settings.json");
}
