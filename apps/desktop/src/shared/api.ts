import type { AppInfo } from "./features/app-info.contract";

export type Api = {
  getAppInfo: () => Promise<AppInfo>;
};
