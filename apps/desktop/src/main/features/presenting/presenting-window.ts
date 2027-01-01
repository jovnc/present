import { BaseWindow } from "electron";

import { addAppView } from "../../lib/app-view";
import { addPageLayer, type FindPage } from "./page-layer";

const BLACK = "#000000";

type PresentingWindow = {
  window: BaseWindow;
  text: string;
};

let current: PresentingWindow | null = null;

type Opening = {
  text: string;
  title: string;
  findPage: FindPage;
  onClosed: () => void;
};

export function openPresentingWindow({ text, title, findPage, onClosed }: Opening) {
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

  current = { window, text };
  previous?.window.close();
}

export function currentlyPresented(): string {
  if (!current) throw new Error("No presentation is open");
  return current.text;
}

export function closePresenting() {
  current?.window.close();
}
