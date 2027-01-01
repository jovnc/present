import { join } from "node:path";

import type { CameraTransform } from "@present/core";
import { SCREEN_WIDTH_PX } from "@shared/features/presenting/constants";
import { pageLaidOutChannel, type Presented, PresentedKind } from "@shared/features/presenting/ipc";
import { BaseWindow, WebContentsView } from "electron";

import { rendererUrl } from "../../lib/renderer-url";
import { createPresentingPage, type PresentingPage } from "./presenting-page";

const TRANSPARENT = "#00000000";
const BLACK = "#000000";

type PresentingWindow = {
  window: BaseWindow;
  page: PresentingPage | null;
  presented: Presented;
};

let current: PresentingWindow | null = null;

export function openPresentingWindow(presented: Presented, title: string, onClosed = () => {}) {
  const previous = current;
  const window = new BaseWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    title,
  });
  window.setAspectRatio(16 / 9);

  const topView = new WebContentsView({
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  const page =
    presented.kind === PresentedKind.Pages
      ? createPresentingPage((layout) => {
          if (current?.page === page) topView.webContents.send(pageLaidOutChannel, layout);
        })
      : null;
  topView.setBackgroundColor(page ? TRANSPARENT : BLACK);
  if (page) window.contentView.addChildView(page.view);
  window.contentView.addChildView(topView);

  const fitToWindow = () => {
    const [width = 0, height = 0] = window.getContentSize();
    topView.setBounds({ x: 0, y: 0, width, height });
    page?.view.setBounds({ x: 0, y: 0, width, height });
    page?.view.webContents.setZoomFactor(width / SCREEN_WIDTH_PX);
  };
  fitToWindow();
  window.on("resize", fitToWindow);
  page?.view.webContents.on("did-navigate", fitToWindow);

  topView.webContents.once("did-finish-load", () => {
    window.show();
    topView.webContents.focus();
  });
  window.on("closed", () => {
    page?.view.webContents.close();
    topView.webContents.close();
    if (current?.window !== window) return;
    current = null;
    onClosed();
  });

  current = { window, page, presented };
  previous?.window.close();
  void topView.webContents.loadURL(`${rendererUrl()}#/presenting`);
}

export function currentlyPresented(): Presented {
  if (!current) throw new Error("No presentation is open");
  return current.presented;
}

export function showPage(url: string | null) {
  if (!current?.page) return;
  const { page, presented } = current;
  if (url !== null && !hasPage(presented, url)) {
    throw new Error("Rejected a page that isn't in the presentation");
  }
  page.show(url);
}

export async function moveCamera(transform: CameraTransform, durationMs: number) {
  await current?.page?.moveCamera(transform, durationMs);
}

export async function capturePage(): Promise<string | null> {
  if (!current?.page) throw new Error("No web page is open");
  return current.page.capture();
}

export function closePresenting() {
  current?.window.close();
}

function hasPage(presented: Presented, url: string): boolean {
  return (
    presented.kind === PresentedKind.Pages &&
    presented.presentation.steps.some((step) => step.page?.to === url)
  );
}
