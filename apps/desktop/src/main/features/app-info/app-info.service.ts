import { app } from "electron";

import type { AppInfo } from "#shared/features/app-info.contract";

export function getAppInfo(): AppInfo {
  return {
    name: app.getName(),
    version: app.getVersion(),
    platform: process.platform,
  };
}
