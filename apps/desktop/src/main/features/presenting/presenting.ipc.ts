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
} from "#shared/features/presenting.contract";

import { handle } from "../../ipc/handle";
import {
  capturePage,
  closePresentation,
  currentPresentation,
  moveCamera,
  showPage,
} from "./presentation-window";

export function registerPresentingIpc() {
  handle(getPresentationChannel, getPresentationArgs, currentPresentation);
  handle(showPageChannel, showPageArgs, showPage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentationChannel, closePresentationArgs, closePresentation);
}
