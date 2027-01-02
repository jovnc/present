import type { Api, Subscribe } from "@shared/api";
import {
  ImageIssueCode,
  IMAGES_ARGUMENT,
  MAX_IMAGE_BYTES,
} from "@shared/features/authoring/constants";
import {
  type AddedImage,
  addImageChannel,
  authoringCommandChannel,
  bringImagesChannel,
  changeFigureChannel,
  chooseImagesChannel,
  choosePageChannel,
  figureReloadedChannel,
  getFigureChannel,
  imageVersionsChannel,
  markCopiedChannel,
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

const imagesAt =
  process.argv.find((each) => each.startsWith(IMAGES_ARGUMENT))?.slice(IMAGES_ARGUMENT.length) ??
  "";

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
  imagesAt,
  chooseImages: () => ipcRenderer.invoke(chooseImagesChannel),
  addImage: async (file) =>
    file.size > MAX_IMAGE_BYTES
      ? { issue: ImageIssueCode.TooLarge }
      : file.arrayBuffer().then(
          (bytes) => sendImage(file, bytes),
          () => ({ issue: ImageIssueCode.Unreadable }),
        ),
  imageVersions: (names) => ipcRenderer.invoke(imageVersionsChannel, imagesAt, names),
  markCopied: (text) => ipcRenderer.invoke(markCopiedChannel, text),
  bringImages: (text) => ipcRenderer.invoke(bringImagesChannel, text),
  onAuthoringCommand: subscribeTo(authoringCommandChannel),
  onFigureReloaded: subscribeTo(figureReloadedChannel),
  getSettings: () => ipcRenderer.invoke(getSettingsChannel),
  changeSettings: (change) => ipcRenderer.invoke(changeSettingsChannel, change),
  onSettingsChanged: subscribeTo(settingsChangedChannel),
  onOpenSettings: subscribeTo(openSettingsChannel),
};

function sendImage(file: File, bytes: ArrayBuffer): Promise<AddedImage> {
  const path = webUtils.getPathForFile(file);
  // Chromium gives every pasted picture this name.
  const name = path === "" && file.name === "image.png" ? "pasted" : file.name;
  return ipcRenderer.invoke(addImageChannel, name, bytes, path);
}

function subscribeTo<Payload>(channel: string): Subscribe<Payload> {
  return (listener) => {
    const handler = (_event: IpcRendererEvent, payload: Payload) => listener(payload);
    ipcRenderer.on(channel, handler);
    return () => ipcRenderer.removeListener(channel, handler);
  };
}

contextBridge.exposeInMainWorld("api", api);
