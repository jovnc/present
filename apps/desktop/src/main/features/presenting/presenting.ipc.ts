import {
  closePresentationArgs,
  closePresentationChannel,
  getPresentationArgs,
  getPresentationChannel,
  showPageArgs,
  showPageChannel,
} from "#shared/features/presentation.contract";

import { handle } from "../../ipc/handle";
import { closePresentation, currentPresentation, showPage } from "./presentation-window";

export function registerPresentingIpc() {
  handle(getPresentationChannel, getPresentationArgs, currentPresentation);
  handle(showPageChannel, showPageArgs, showPage);
  handle(closePresentationChannel, closePresentationArgs, closePresentation);
}
