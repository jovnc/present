import { join } from "node:path";

import type { CameraTransform } from "@present/core";
import { SCREEN_WIDTH_PX } from "@shared/features/presenting/constants";
import {
  pageCameraChannel,
  pageCameraShownChannel,
  type PageLayout,
  pageLayoutChannel,
  pageMeasureChannel,
  type PagePlace,
} from "@shared/features/presenting/ipc";
import { type Rectangle, session, WebContentsView } from "electron";
import { z } from "zod";

export const PRESENTING_PAGES = "presenting-pages";
const CAMERA_SHOWN_TIMEOUT_MS = 300;

const pageLayoutArgs = z.tuple([z.number().positive(), z.boolean()]);
const cameraShownArgs = z.tuple([z.number().int()]);

export type PresentingPage = ReturnType<typeof createPresentingPage>;

type PresentingPageOptions = {
  onLayout: (layout: PageLayout) => void;
  onLoaded: (url: string) => void;
  onFailed: (url: string) => void;
};

export function createPresentingPage({ onLayout, onLoaded, onFailed }: PresentingPageOptions) {
  let requestedPage: string | null = null;
  let shownPage: string | null = null;
  let place: PagePlace | null = null;
  let cameraMoves = 0;
  let loads = 0;
  let lastArrived = 0;
  const cameraWaits = new Map<number, () => void>();

  const view = new WebContentsView({
    webPreferences: {
      partition: PRESENTING_PAGES,
      focusOnNavigation: false,
      preload: join(import.meta.dirname, "presenting-page.cjs"),
    },
  });
  const contents = view.webContents;
  view.setVisible(false);

  contents.on("will-redirect", (event, url) => {
    if (!url.startsWith("https://")) event.preventDefault();
  });
  session
    .fromPartition(PRESENTING_PAGES)
    .setPermissionRequestHandler((_, __, allow) => allow(false));

  contents.on("did-navigate", () => {
    arrive();
    scaleToPlace();
  });
  contents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (!isMainFrame || shownPage === requestedPage || url !== requestedPage) return;
    arrive();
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

  function arrive() {
    shownPage = requestedPage;
    lastArrived = loads;
    if (shownPage !== null) onLoaded(shownPage);
  }

  function show(url: string | null) {
    view.setVisible(url !== null);
    if (url === null) return;
    if (url === requestedPage) {
      if (shownPage === requestedPage) contents.send(pageMeasureChannel);
      return;
    }
    requestedPage = url;
    void load(url);
  }

  async function load(url: string) {
    loads += 1;
    const own = loads;
    await contents.loadURL(url).catch(() => undefined);
    if (own !== loads || lastArrived === own) return;
    requestedPage = null;
    shownPage = null;
    view.setVisible(false);
    onFailed(url);
  }

  function moveTo(next: PagePlace) {
    place = next;
    view.setBounds(boundsAround(next));
    scaleToPlace();
  }

  // Zooming would change every other view of the same site, and stops at a quarter size.
  function scaleToPlace() {
    if (!place || shownPage === null) return;
    const scale = place.width / SCREEN_WIDTH_PX;
    const size = { width: SCREEN_WIDTH_PX, height: Math.round(place.height / scale) };
    contents.enableDeviceEmulation({
      screenPosition: "desktop",
      screenSize: size,
      viewSize: size,
      viewPosition: { x: 0, y: 0 },
      deviceScaleFactor: 0,
      scale,
    });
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

  return { view, show, moveTo, moveCamera, capture };
}

function boundsAround({ x, y, width, height }: PagePlace): Rectangle {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  return {
    x: left,
    y: top,
    width: Math.ceil(x + width) - left,
    height: Math.ceil(y + height) - top,
  };
}
