import { contextBridge, ipcRenderer } from "electron";

import type { Api } from "#shared/api";
import { getAppInfoChannel } from "#shared/features/app-info.contract";

const api: Api = {
  getAppInfo: () => ipcRenderer.invoke(getAppInfoChannel),
};

contextBridge.exposeInMainWorld("api", api);
