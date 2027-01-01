import {
  changeFigureArgs,
  changeFigureChannel,
  getFigureArgs,
  getFigureChannel,
  presentFigureArgs,
  presentFigureChannel,
} from "@shared/features/authoring/ipc";

import { changeFigure, currentFigure } from "../features/authoring/open-figures";
import { presentFigure } from "../features/authoring/present-figure";
import { handle } from "./handle";

export function registerAuthoringIpc() {
  handle(getFigureChannel, getFigureArgs, currentFigure);
  handle(changeFigureChannel, changeFigureArgs, changeFigure);
  handle(presentFigureChannel, presentFigureArgs, presentFigure);
}
