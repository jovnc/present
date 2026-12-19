import { join } from "node:path";

import type { Presentation } from "@present/core";
import { BaseWindow, session, WebContentsView, type WebContents } from "electron";

import { rendererUrl } from "../../renderer-url";

const CANVAS_WIDTH = 1920;
const PRESENTED_PAGES = "presented-pages";

type OpenPresentation = {
  window: BaseWindow;
  pageView: WebContentsView;
  presentation: Presentation;
  requestedPage: string | null;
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

  const pageView = new WebContentsView({
    webPreferences: { partition: PRESENTED_PAGES, focusOnNavigation: false },
  });
  const topView = new WebContentsView({
    webPreferences: { preload: join(import.meta.dirname, "preload.cjs") },
  });
  topView.setBackgroundColor("#00000000");
  pageView.setVisible(false);
  window.contentView.addChildView(pageView);
  window.contentView.addChildView(topView);

  lockDown(pageView.webContents);
  lockDown(topView.webContents);
  pageView.webContents.on("will-redirect", (event, url) => {
    if (!url.startsWith("https://")) event.preventDefault();
  });
  session
    .fromPartition(PRESENTED_PAGES)
    .setPermissionRequestHandler((_, __, allow) => allow(false));

  const fitToWindow = () => {
    const [width = 0, height = 0] = window.getContentSize();
    pageView.setBounds({ x: 0, y: 0, width, height });
    topView.setBounds({ x: 0, y: 0, width, height });
    pageView.webContents.setZoomFactor(width / CANVAS_WIDTH);
  };
  fitToWindow();
  window.on("resize", fitToWindow);
  pageView.webContents.on("did-navigate", fitToWindow);

  topView.webContents.once("did-finish-load", () => {
    window.show();
    topView.webContents.focus();
  });
  window.on("closed", () => {
    pageView.webContents.close();
    topView.webContents.close();
    if (current?.window === window) current = null;
  });

  current = { window, pageView, presentation, requestedPage: null };
  previous?.window.close();
  void topView.webContents.loadURL(`${rendererUrl}#/present`);
}

export function currentPresentation(): Presentation {
  if (!current) throw new Error("No presentation is open");
  return current.presentation;
}

export function showPage(url: string | null) {
  if (!current) return;
  const { pageView, presentation } = current;
  if (url !== null && !presentation.steps.some((step) => step.page === url)) {
    throw new Error("Rejected a page that isn't in the presentation");
  }
  pageView.setVisible(url !== null);
  if (url !== null && url !== current.requestedPage) {
    current.requestedPage = url;
    pageView.webContents.loadURL(url).catch(() => undefined);
  }
}

export function closePresentation() {
  current?.window.close();
}

function lockDown(contents: WebContents) {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event) => event.preventDefault());
}
