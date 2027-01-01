import {
  capturePageArgs,
  capturePageChannel,
  closePresentingArgs,
  closePresentingChannel,
  getPresentedArgs,
  getPresentedChannel,
  moveCameraArgs,
  moveCameraChannel,
  showPageArgs,
  showPageChannel,
} from "@shared/features/presenting/ipc";

import {
  capturePage,
  closePresenting,
  currentlyPresented,
  moveCamera,
  showPage,
} from "../features/presenting/presenting-window";
import { handle } from "./handle";

export function registerPresentingIpc() {
  handle(getPresentedChannel, getPresentedArgs, currentlyPresented);
  handle(showPageChannel, showPageArgs, showPage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentingChannel, closePresentingArgs, closePresenting);
}
