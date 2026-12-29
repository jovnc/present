import { getFigureArgs, getFigureChannel } from "@shared/features/authoring/ipc";

import { currentFigure } from "../features/authoring/open-figures";
import { handle } from "./handle";

export function registerAuthoringIpc() {
  handle(getFigureChannel, getFigureArgs, currentFigure);
}
