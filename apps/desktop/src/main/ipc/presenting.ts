import {
  capturePageArgs,
  capturePageChannel,
  closePresentingArgs,
  closePresentingChannel,
  getPresentationArgs,
  getPresentationChannel,
  moveCameraArgs,
  moveCameraChannel,
  showPageArgs,
  showPageChannel,
} from "@shared/features/presenting/ipc";

import {
  capturePage,
  closePresenting,
  currentPresentation,
  moveCamera,
  showPage,
} from "../features/presenting/presenting-window";
import { handle } from "./handle";

export function registerPresentingIpc() {
  handle(getPresentationChannel, getPresentationArgs, currentPresentation);
  handle(showPageChannel, showPageArgs, showPage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentingChannel, closePresentingArgs, closePresenting);
}
