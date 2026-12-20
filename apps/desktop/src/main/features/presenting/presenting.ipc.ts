import { ipcMain } from "electron";
import { z } from "zod";

import { pageCameraShownChannel, pageLayoutChannel } from "#shared/features/page.contract";
import {
  capturePageArgs,
  capturePageChannel,
  closePresentationArgs,
  closePresentationChannel,
  getPresentationArgs,
  getPresentationChannel,
  moveCameraArgs,
  moveCameraChannel,
  showPageArgs,
  showPageChannel,
} from "#shared/features/presentation.contract";

import { handle } from "../../ipc/handle";
import {
  cameraShown,
  capturePage,
  closePresentation,
  currentPresentation,
  moveCamera,
  pageLaidOut,
  showPage,
} from "./presentation-window";

const pageLayoutArgs = z.tuple([z.number().positive(), z.boolean()]);
const cameraShownArgs = z.tuple([z.number().int()]);

export function registerPresentingIpc() {
  handle(getPresentationChannel, getPresentationArgs, currentPresentation);
  handle(showPageChannel, showPageArgs, showPage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentationChannel, closePresentationArgs, closePresentation);
  ipcMain.on(pageLayoutChannel, (event, ...args) => {
    const parsed = pageLayoutArgs.safeParse(args);
    if (parsed.success) pageLaidOut(event.sender, ...parsed.data);
  });
  ipcMain.on(pageCameraShownChannel, (event, ...args) => {
    const parsed = cameraShownArgs.safeParse(args);
    if (parsed.success) cameraShown(event.sender, ...parsed.data);
  });
}
