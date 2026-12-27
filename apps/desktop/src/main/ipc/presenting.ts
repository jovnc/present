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
} from "@shared/features/presenting/ipc";

import {
  capturePage,
  closePresentation,
  currentPresentation,
  moveCamera,
  showPage,
} from "../features/presenting/presentation-window";
import { handle } from "./handle";

export function registerPresentingIpc() {
  handle(getPresentationChannel, getPresentationArgs, currentPresentation);
  handle(showPageChannel, showPageArgs, showPage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentationChannel, closePresentationArgs, closePresentation);
}
