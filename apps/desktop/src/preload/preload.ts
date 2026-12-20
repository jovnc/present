import { contextBridge, ipcRenderer } from "electron";

import type { Api } from "#shared/api";
import {
  closePresentationChannel,
  getPresentationChannel,
  showPageChannel,
} from "#shared/features/presentation.contract";

const api: Api = {
  getPresentation: () => ipcRenderer.invoke(getPresentationChannel),
  showPage: (url) => ipcRenderer.invoke(showPageChannel, url),
  closePresentation: () => ipcRenderer.invoke(closePresentationChannel),
};

contextBridge.exposeInMainWorld("api", api);
