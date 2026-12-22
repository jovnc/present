import { join } from "node:path";

import type { CameraTransform } from "@present/core";
import { session, WebContentsView } from "electron";
import { z } from "zod";

import {
  pageCameraChannel,
  pageCameraShownChannel,
  pageLayoutChannel,
  pageMeasureChannel,
} from "#shared/features/page.contract";
import type { PageLayout } from "#shared/features/presenting.contract";

import { lockDown } from "./lock-down";

const PRESENTED_PAGES = "presented-pages";
const CAMERA_SHOWN_TIMEOUT_MS = 300;

const pageLayoutArgs = z.tuple([z.number().positive(), z.boolean()]);
const cameraShownArgs = z.tuple([z.number().int()]);

export type PresentedPage = ReturnType<typeof createPresentedPage>;

export function createPresentedPage(onLayout: (layout: PageLayout) => void) {
  let requestedPage: string | null = null;
  let shownPage: string | null = null;
  let cameraMoves = 0;
  const cameraWaits = new Map<number, () => void>();

  const view = new WebContentsView({
    webPreferences: {
      partition: PRESENTED_PAGES,
      focusOnNavigation: false,
      preload: join(import.meta.dirname, "page-preload.cjs"),
    },
  });
  const contents = view.webContents;
  view.setVisible(false);

  lockDown(contents);
  contents.on("will-redirect", (event, url) => {
    if (!url.startsWith("https://")) event.preventDefault();
  });
  session
    .fromPartition(PRESENTED_PAGES)
    .setPermissionRequestHandler((_, __, allow) => allow(false));

  contents.on("did-navigate", () => {
    shownPage = requestedPage;
  });
  contents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (!isMainFrame || shownPage === requestedPage || url !== requestedPage) return;
    shownPage = requestedPage;
    contents.send(pageMeasureChannel);
  });

  contents.ipc.on(pageLayoutChannel, (_event, ...args) => {
    const parsed = pageLayoutArgs.safeParse(args);
    if (!parsed.success || shownPage === null) return;
    const [height, ready] = parsed.data;
    onLayout({ page: shownPage, height, ready });
  });
  contents.ipc.on(pageCameraShownChannel, (_event, ...args) => {
    const parsed = cameraShownArgs.safeParse(args);
    if (parsed.success) cameraWaits.get(parsed.data[0])?.();
  });

  function show(url: string | null) {
    view.setVisible(url !== null);
    if (url === null || url === requestedPage) return;
    requestedPage = url;
    contents.loadURL(url).catch(() => undefined);
  }

  async function moveCamera(transform: CameraTransform, durationMs: number) {
    const move = ++cameraMoves;
    contents.send(pageCameraChannel, transform, durationMs, move);
    if (durationMs > 0) return;
    const { promise, resolve } = Promise.withResolvers<void>();
    cameraWaits.set(move, resolve);
    const timeout = setTimeout(resolve, CAMERA_SHOWN_TIMEOUT_MS);
    await promise;
    clearTimeout(timeout);
    cameraWaits.delete(move);
  }

  async function capture(): Promise<string | null> {
    const image = await contents.capturePage().catch(() => null);
    if (!image || image.isEmpty()) return null;
    return `data:image/jpeg;base64,${image.toJPEG(90).toString("base64")}`;
  }

  return { view, show, moveCamera, capture };
}
