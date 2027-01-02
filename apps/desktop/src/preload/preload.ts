import type { Api, Subscribe } from "@shared/api";
import {
  authoringCommandChannel,
  changeFigureChannel,
  choosePageChannel,
  figureReloadedChannel,
  getFigureChannel,
  namePageChannel,
  presentFigureChannel,
} from "@shared/features/authoring/ipc";
import {
  capturePageChannel,
  closePresentingChannel,
  getPresentedChannel,
  moveCameraChannel,
  pageIssueChannel,
  pageLaidOutChannel,
  placePageChannel,
  showPageChannel,
} from "@shared/features/presenting/ipc";
import {
  changeSettingsChannel,
  getSettingsChannel,
  openSettingsChannel,
  settingsChangedChannel,
} from "@shared/features/settings/ipc";
import { contextBridge, type IpcRendererEvent, ipcRenderer, webUtils } from "electron";

const api: Api = {
  getPresented: () => ipcRenderer.invoke(getPresentedChannel),
  showPage: (page) => ipcRenderer.invoke(showPageChannel, page),
  placePage: (place) => ipcRenderer.invoke(placePageChannel, place),
  moveCamera: (transform, durationMs) =>
    ipcRenderer.invoke(moveCameraChannel, transform, durationMs),
  capturePage: () => ipcRenderer.invoke(capturePageChannel),
  onPageLayout: subscribeTo(pageLaidOutChannel),
  onPageIssue: subscribeTo(pageIssueChannel),
  closePresenting: () => ipcRenderer.invoke(closePresentingChannel),
  getFigure: () => ipcRenderer.invoke(getFigureChannel),
  changeFigure: (text) => ipcRenderer.invoke(changeFigureChannel, text),
  presentFigure: (step) => ipcRenderer.invoke(presentFigureChannel, step),
  choosePage: () => ipcRenderer.invoke(choosePageChannel),
  namePage: (file) => ipcRenderer.invoke(namePageChannel, webUtils.getPathForFile(file)),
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
