import { contextBridge, type IpcRendererEvent, ipcRenderer } from "electron";

import type { Api } from "#shared/api";
import {
  capturePageChannel,
  closePresentationChannel,
  getPresentationChannel,
  moveCameraChannel,
  type PageLayout,
  pageLaidOutChannel,
  showPageChannel,
} from "#shared/features/presentation.contract";

const api: Api = {
  getPresentation: () => ipcRenderer.invoke(getPresentationChannel),
  showPage: (url) => ipcRenderer.invoke(showPageChannel, url),
  moveCamera: (transform, durationMs) =>
    ipcRenderer.invoke(moveCameraChannel, transform, durationMs),
  capturePage: () => ipcRenderer.invoke(capturePageChannel),
  onPageLayout: (listener) => {
    const handler = (_event: IpcRendererEvent, layout: PageLayout) => listener(layout);
    ipcRenderer.on(pageLaidOutChannel, handler);
    return () => ipcRenderer.removeListener(pageLaidOutChannel, handler);
  },
  closePresentation: () => ipcRenderer.invoke(closePresentationChannel),
};

contextBridge.exposeInMainWorld("api", api);
