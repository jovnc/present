import {
  addImageArgs,
  addImageChannel,
  bringImagesArgs,
  bringImagesChannel,
  changeFigureArgs,
  changeFigureChannel,
  chooseImagesArgs,
  chooseImagesChannel,
  choosePageArgs,
  choosePageChannel,
  getFigureArgs,
  getFigureChannel,
  imageVersionsArgs,
  imageVersionsChannel,
  markCopiedArgs,
  markCopiedChannel,
  namePageArgs,
  namePageChannel,
  presentFigureArgs,
  presentFigureChannel,
} from "@shared/features/authoring/ipc";

import { chooseImages } from "../features/authoring/choose-images";
import { choosePage, namePage } from "../features/authoring/choose-page";
import { changeFigure, currentFigure, figureFrom } from "../features/authoring/open-figures";
import { presentFigure } from "../features/authoring/present-figure";
import { addImage, bringImages, type FigureImages } from "../features/images/figure-images";
import { versionsAt } from "../features/images/image-hosts";
import { handle } from "./handle";

export function registerAuthoringIpc() {
  let copied: { text: string; from: FigureImages } | null = null;
  handle(getFigureChannel, getFigureArgs, currentFigure);
  handle(changeFigureChannel, changeFigureArgs, changeFigure);
  handle(choosePageChannel, choosePageArgs, choosePage);
  handle(namePageChannel, namePageArgs, namePage);
  handle(chooseImagesChannel, chooseImagesArgs, chooseImages);
  handle(addImageChannel, addImageArgs, (name, bytes, path, sender) =>
    addImage(figureFrom(sender), name, Buffer.from(bytes), path),
  );
  handle(imageVersionsChannel, imageVersionsArgs, versionsAt);
  handle(markCopiedChannel, markCopiedArgs, (text, sender) => {
    const { path, images } = figureFrom(sender);
    copied = { text, from: { path, images } };
  });
  handle(bringImagesChannel, bringImagesArgs, (text, sender) => {
    // Windows gives the clipboard's lines back with its own endings.
    const isCopied = copied?.text === text.replaceAll("\r\n", "\n");
    return bringImages(isCopied && copied ? copied.from : null, figureFrom(sender), text);
  });
  handle(presentFigureChannel, presentFigureArgs, presentFigure);
}
