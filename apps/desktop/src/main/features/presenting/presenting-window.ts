import type { Presented } from "@shared/features/presenting/ipc";
import { BaseWindow } from "electron";

import { addAppView } from "../../lib/app-view";
import { addPageLayer, type FindPage } from "./page-layer";

const BLACK = "#000000";

type PresentingWindow = {
  window: BaseWindow;
  presented: Presented;
};

let current: PresentingWindow | null = null;

type Opening = {
  presented: Presented;
  title: string;
  findPage: FindPage;
  onClosed?: () => void;
};

export function openPresentingWindow({ presented, title, findPage, onClosed = () => {} }: Opening) {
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

  addPageLayer(window, addAppView(window, "/presenting"), findPage);
  window.on("closed", () => {
    if (current?.window !== window) return;
    current = null;
    onClosed();
  });

  current = { window, presented };
  previous?.window.close();
}

export function currentlyPresented(): Presented {
  if (!current) throw new Error("No presentation is open");
  return current.presented;
}

export function closePresenting() {
  current?.window.close();
}
