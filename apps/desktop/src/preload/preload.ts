import type { Api } from "@shared/api";
import { getFigureChannel } from "@shared/features/authoring/ipc";
import {
  capturePageChannel,
  closePresentingChannel,
  getPresentationChannel,
  moveCameraChannel,
  type PageLayout,
  pageLaidOutChannel,
  showPageChannel,
} from "@shared/features/presenting/ipc";
import { contextBridge, type IpcRendererEvent, ipcRenderer } from "electron";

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
  closePresenting: () => ipcRenderer.invoke(closePresentingChannel),
  getFigure: () => ipcRenderer.invoke(getFigureChannel),
};

contextBridge.exposeInMainWorld("api", api);
