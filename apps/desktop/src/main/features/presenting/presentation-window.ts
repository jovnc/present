import { join } from "node:path";

import type { CameraTransform, Presentation } from "@present/core";
import { BaseWindow, session, WebContentsView, type WebContents } from "electron";

import {
  pageCameraChannel,
  pageMeasureChannel,
  SCREEN_WIDTH_PX,
} from "#shared/features/page.contract";
import { pageLaidOutChannel, type PageLayout } from "#shared/features/presentation.contract";

import { rendererUrl } from "../../renderer-url";

const PRESENTED_PAGES = "presented-pages";
const CAMERA_SHOWN_TIMEOUT_MS = 300;

type OpenPresentation = {
  window: BaseWindow;
  pageView: WebContentsView;
  topView: WebContentsView;
  presentation: Presentation;
  requestedPage: string | null;
  shownPage: string | null;
};

let current: OpenPresentation | null = null;
let cameraMoves = 0;
const cameraWaits = new Map<number, () => void>();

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
    webPreferences: {
      partition: PRESENTED_PAGES,
      focusOnNavigation: false,
      preload: join(import.meta.dirname, "page-preload.cjs"),
    },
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
    pageView.webContents.setZoomFactor(width / SCREEN_WIDTH_PX);
  };
  fitToWindow();
  window.on("resize", fitToWindow);
  pageView.webContents.on("did-navigate", () => {
    fitToWindow();
    if (current?.pageView === pageView) current.shownPage = current.requestedPage;
  });
  pageView.webContents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (!isMainFrame || current?.pageView !== pageView) return;
    if (current.shownPage === current.requestedPage || url !== current.requestedPage) return;
    current.shownPage = current.requestedPage;
    pageView.webContents.send(pageMeasureChannel);
  });

  topView.webContents.once("did-finish-load", () => {
    window.show();
    topView.webContents.focus();
  });
  window.on("closed", () => {
    pageView.webContents.close();
    topView.webContents.close();
    if (current?.window === window) current = null;
  });

  current = { window, pageView, topView, presentation, requestedPage: null, shownPage: null };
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
  if (url !== null && !presentation.steps.some((step) => step.page?.to === url)) {
    throw new Error("Rejected a page that isn't in the presentation");
  }
  pageView.setVisible(url !== null);
  if (url !== null && url !== current.requestedPage) {
    current.requestedPage = url;
    pageView.webContents.loadURL(url).catch(() => undefined);
  }
}

export async function moveCamera(transform: CameraTransform, durationMs: number) {
  if (!current) return;
  const move = ++cameraMoves;
  current.pageView.webContents.send(pageCameraChannel, transform, durationMs, move);
  if (durationMs > 0) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      cameraWaits.delete(move);
      resolve();
    };
    cameraWaits.set(move, done);
    setTimeout(done, CAMERA_SHOWN_TIMEOUT_MS);
  });
}

export function cameraShown(sender: WebContents, move: number) {
  if (sender === current?.pageView.webContents) cameraWaits.get(move)?.();
}

export async function capturePage(): Promise<string | null> {
  if (!current) throw new Error("No presentation is open");
  const image = await current.pageView.webContents.capturePage().catch(() => null);
  if (!image || image.isEmpty()) return null;
  return `data:image/jpeg;base64,${image.toJPEG(90).toString("base64")}`;
}

export function pageLaidOut(sender: WebContents, height: number, ready: boolean) {
  if (!current || sender !== current.pageView.webContents || current.shownPage === null) return;
  const layout: PageLayout = { page: current.shownPage, height, ready };
  current.topView.webContents.send(pageLaidOutChannel, layout);
}

export function closePresentation() {
  current?.window.close();
}

function lockDown(contents: WebContents) {
  contents.setWindowOpenHandler(() => ({ action: "deny" }));
  contents.on("will-navigate", (event) => event.preventDefault());
}
