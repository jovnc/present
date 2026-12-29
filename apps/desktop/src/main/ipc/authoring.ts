import {
  changeFigureArgs,
  changeFigureChannel,
  getFigureArgs,
  getFigureChannel,
} from "@shared/features/authoring/ipc";

import { changeFigure, currentFigure } from "../features/authoring/open-figures";
import { handle } from "./handle";

export function registerAuthoringIpc() {
  handle(getFigureChannel, getFigureArgs, currentFigure);
  handle(changeFigureChannel, changeFigureArgs, changeFigure);
}
