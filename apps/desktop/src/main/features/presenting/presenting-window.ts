import type { Presented } from "@shared/features/presenting/ipc";
import { BaseWindow } from "electron";

import { addAppView } from "../../lib/app-view";
import type { FigureImages } from "../images/figure-images";
import { hostImages } from "../images/image-hosts";
import { addPageLayer, type FindPage } from "./page-layer";

const BLACK = "#000000";

type PresentingWindow = {
  window: BaseWindow;
  presented: Presented;
};

let current: PresentingWindow | null = null;

type Opening = Presented & {
  title: string;
  images: FigureImages;
  findPage: FindPage;
  onClosed: () => void;
};

export function openPresentingWindow({ text, step, title, images, findPage, onClosed }: Opening) {
  const previous = current;
  const window = new BaseWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    title,
    backgroundColor: BLACK,
  });
  window.setAspectRatio(16 / 9);

  addPageLayer(
    window,
    addAppView(
      window,
      "/presenting",
      hostImages(window, () => images),
    ),
    findPage,
  );
  window.on("closed", () => {
    if (current?.window !== window) return;
    current = null;
    onClosed();
  });

  current = { window, presented: { text, step } };
  previous?.window.close();
}

export function currentlyPresented(): Presented {
  if (!current) throw new Error("No presentation is open");
  return current.presented;
}

export function closePresenting() {
  current?.window.close();
}
