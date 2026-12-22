import { join } from "node:path";

import type { CameraTransform, Presentation } from "@present/core";
import { BaseWindow, WebContentsView } from "electron";

import { SCREEN_WIDTH_PX } from "#shared/features/page.contract";
import { pageLaidOutChannel } from "#shared/features/presenting.contract";

import { rendererUrl } from "../../renderer-url";
import { lockDown } from "./lock-down";
import { createPresentedPage, type PresentedPage } from "./presented-page";

type OpenPresentation = {
  window: BaseWindow;
  page: PresentedPage;
  presentation: Presentation;
};

let current: OpenPresentation | null = null;

export function openPresentationWindow(presentation: Presentation, title: string) {
  const previous = current;
  const window = new BaseWindow({
    width: 1280,
    height: 720,
    useContentSize: true,
    show: false,
    title,
  });
  window.setAspectRatio(16 / 9);

  const page = createPresentedPage((layout) => {
    if (current?.page === page) topView.webContents.send(pageLaidOutChannel, layout);
  });
  const topView = new WebContentsView({
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  topView.setBackgroundColor("#00000000");
  lockDown(topView.webContents);
  window.contentView.addChildView(page.view);
  window.contentView.addChildView(topView);

  const fitToWindow = () => {
    const [width = 0, height = 0] = window.getContentSize();
    page.view.setBounds({ x: 0, y: 0, width, height });
    topView.setBounds({ x: 0, y: 0, width, height });
    page.view.webContents.setZoomFactor(width / SCREEN_WIDTH_PX);
  };
  fitToWindow();
  window.on("resize", fitToWindow);
  page.view.webContents.on("did-navigate", fitToWindow);

  topView.webContents.once("did-finish-load", () => {
    window.show();
    topView.webContents.focus();
  });
  window.on("closed", () => {
    page.view.webContents.close();
    topView.webContents.close();
    if (current?.window === window) current = null;
  });

  current = { window, page, presentation };
  previous?.window.close();
  void topView.webContents.loadURL(`${rendererUrl}#/present`);
}

export function currentPresentation(): Presentation {
  if (!current) throw new Error("No presentation is open");
  return current.presentation;
}

export function showPage(url: string | null) {
  if (!current) return;
  const { page, presentation } = current;
  if (url !== null && !presentation.steps.some((step) => step.page?.to === url)) {
    throw new Error("Rejected a page that isn't in the presentation");
  }
  page.show(url);
}

export async function moveCamera(transform: CameraTransform, durationMs: number) {
  await current?.page.moveCamera(transform, durationMs);
}

export async function capturePage(): Promise<string | null> {
  if (!current) throw new Error("No presentation is open");
  return current.page.capture();
}

export function closePresentation() {
  current?.window.close();
}
