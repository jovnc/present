import {
  changeFigureArgs,
  changeFigureChannel,
  choosePageArgs,
  choosePageChannel,
  getFigureArgs,
  getFigureChannel,
  namePageArgs,
  namePageChannel,
  presentFigureArgs,
  presentFigureChannel,
} from "@shared/features/authoring/ipc";

import { choosePage, namePage } from "../features/authoring/choose-page";
import { changeFigure, currentFigure } from "../features/authoring/open-figures";
import { presentFigure } from "../features/authoring/present-figure";
import { handle } from "./handle";

export function registerAuthoringIpc() {
  handle(getFigureChannel, getFigureArgs, currentFigure);
  handle(changeFigureChannel, changeFigureArgs, changeFigure);
  handle(choosePageChannel, choosePageArgs, choosePage);
  handle(namePageChannel, namePageArgs, namePage);
  handle(presentFigureChannel, presentFigureArgs, presentFigure);
}
