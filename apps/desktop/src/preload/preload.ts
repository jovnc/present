import type { Api, Subscribe } from "@shared/api";
import {
  authoringCommandChannel,
  changeFigureChannel,
  figureReloadedChannel,
  getFigureChannel,
} from "@shared/features/authoring/ipc";
import {
  capturePageChannel,
  closePresentingChannel,
  getPresentationChannel,
  moveCameraChannel,
  pageLaidOutChannel,
  showPageChannel,
} from "@shared/features/presenting/ipc";
import {
  changeSettingsChannel,
  getSettingsChannel,
  openSettingsChannel,
  settingsChangedChannel,
} from "@shared/features/settings/ipc";
import { contextBridge, type IpcRendererEvent, ipcRenderer } from "electron";

const api: Api = {
  getPresentation: () => ipcRenderer.invoke(getPresentationChannel),
  showPage: (url) => ipcRenderer.invoke(showPageChannel, url),
  moveCamera: (transform, durationMs) =>
    ipcRenderer.invoke(moveCameraChannel, transform, durationMs),
  capturePage: () => ipcRenderer.invoke(capturePageChannel),
  onPageLayout: subscribeTo(pageLaidOutChannel),
  closePresenting: () => ipcRenderer.invoke(closePresentingChannel),
  getFigure: () => ipcRenderer.invoke(getFigureChannel),
  changeFigure: (text) => ipcRenderer.invoke(changeFigureChannel, text),
  onAuthoringCommand: subscribeTo(authoringCommandChannel),
  onFigureReloaded: subscribeTo(figureReloadedChannel),
  getSettings: () => ipcRenderer.invoke(getSettingsChannel),
  changeSettings: (change) => ipcRenderer.invoke(changeSettingsChannel, change),
  onSettingsChanged: subscribeTo(settingsChangedChannel),
  onOpenSettings: subscribeTo(openSettingsChannel),
};

function subscribeTo<Payload>(channel: string): Subscribe<Payload> {
  return (listener) => {
    const handler = (_event: IpcRendererEvent, payload: Payload) => listener(payload);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld("api", api);
