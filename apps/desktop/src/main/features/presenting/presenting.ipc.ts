import { ipcMain } from "electron";
import { z } from "zod";

import { pageLayoutChannel } from "#shared/features/page.contract";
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
  capturePage,
  closePresentation,
  currentPresentation,
  moveCamera,
  pageLaidOut,
  showPage,
} from "./presentation-window";

const pageLayoutArgs = z.tuple([z.number().positive()]);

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
}
