import {
  capturePageArgs,
  capturePageChannel,
  closePresentingArgs,
  closePresentingChannel,
  getPresentedArgs,
  getPresentedChannel,
  moveCameraArgs,
  moveCameraChannel,
  placePageArgs,
  placePageChannel,
  showPageArgs,
  showPageChannel,
} from "@shared/features/presenting/ipc";

import { capturePage, moveCamera, placePage, showPage } from "../features/presenting/page-layer";
import { closePresenting, currentlyPresented } from "../features/presenting/presenting-window";
import { handle } from "./handle";

export function registerPresentingIpc() {
  handle(getPresentedChannel, getPresentedArgs, currentlyPresented);
  handle(showPageChannel, showPageArgs, showPage);
  handle(placePageChannel, placePageArgs, placePage);
  handle(moveCameraChannel, moveCameraArgs, moveCamera);
  handle(capturePageChannel, capturePageArgs, capturePage);
  handle(closePresentingChannel, closePresentingArgs, closePresenting);
}
