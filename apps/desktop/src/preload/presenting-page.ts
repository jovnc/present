import type { CameraTransform } from "@present/core";
import {
  CAMERA_EASING,
  SCREEN_HEIGHT_PX,
  SCREEN_WIDTH_PX,
} from "@shared/features/presenting/constants";
import {
  pageCameraChannel,
  pageCameraShownChannel,
  pageLayoutChannel,
  pageMeasureChannel,
} from "@shared/features/presenting/ipc";
import { ipcRenderer } from "electron";

const PAINT_TIMEOUT_MS = 100;
const SURROUND_SHADOWS =
  "0 0 0 1px rgb(0 0 0 / 6%), 0 6px 26px rgb(0 0 0 / 22%), 0 0 0 100000px light-dark(#ececef, #0f0f11)";

let surround: HTMLElement | null = null;
let reportedHeight = 0;
let reportQueued = false;
let ready = false;
let reportedReady = false;

ipcRenderer.on(
  pageCameraChannel,
  (_event, transform: CameraTransform, durationMs: number, move: number) =>
    moveCamera(transform, durationMs, move),
);
ipcRenderer.on(pageMeasureChannel, () => {
  reportedHeight = 0;
  reportLayout();
});
window.addEventListener("scroll", () => {
  if (scrollX || scrollY) scrollTo(0, 0);
});

window.addEventListener("DOMContentLoaded", () => {
  setImportant(document.documentElement, { overflow: "hidden", "transform-origin": "0 0" });
  const observer = new ResizeObserver(reportLayout);
  observer.observe(document.documentElement);
  if (document.body) observer.observe(document.body);
  new MutationObserver((records) => {
    if (records.some(({ target }) => target !== surround)) queueReport();
  }).observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    characterData: true,
  });
  window.addEventListener("load", queueReport, true);
  reportLayout();
});

window.addEventListener("load", () => {
  void nextPaint().then(() => {
    ready = true;
    reportLayout();
  });
});

function moveCamera({ scale, x, y }: CameraTransform, durationMs: number, move: number) {
  const root = document.documentElement;
  surround ??= addSurround();
  setImportant(root, {
    transition: durationMs > 0 ? `transform ${durationMs}ms ${CAMERA_EASING}` : "none",
    transform: `translate(${(x / 100) * SCREEN_WIDTH_PX}px, ${(y / 100) * SCREEN_HEIGHT_PX}px) scale(${scale})`,
  });
  if (durationMs > 0) return;
  root.getBoundingClientRect();
  void nextPaint().then(() => ipcRenderer.send(pageCameraShownChannel, move));
}

function queueReport() {
  if (reportQueued) return;
  reportQueued = true;
  requestAnimationFrame(() => {
    reportQueued = false;
    reportLayout();
  });
}

function reportLayout() {
  const height = pageHeightPx();
  if (surround) setImportant(surround, { height: `${height}px` });
  if (height === reportedHeight && ready === reportedReady) return;
  reportedHeight = height;
  reportedReady = ready;
  ipcRenderer.send(pageLayoutChannel, (height / SCREEN_HEIGHT_PX) * 100, ready);
}

function nextPaint() {
  return Promise.race([
    new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    new Promise((resolve) => setTimeout(resolve, PAINT_TIMEOUT_MS)),
  ]);
}

function pageHeightPx(): number {
  const { documentElement: root, body } = document;
  return Math.max(
    SCREEN_HEIGHT_PX,
    root.offsetHeight,
    body?.scrollHeight ?? 0,
    body?.offsetHeight ?? 0,
  );
}

function addSurround(): HTMLElement {
  const box = document.createElement("present-surround");
  setImportant(box, {
    all: "initial",
    "color-scheme": "light dark",
    display: "block",
    position: "absolute",
    left: "0",
    top: "0",
    width: `${SCREEN_WIDTH_PX}px`,
    height: `${pageHeightPx()}px`,
    "pointer-events": "none",
    "z-index": "2147483647",
    "box-shadow": SURROUND_SHADOWS,
  });
  document.documentElement.append(box);
  return box;
}

function setImportant(element: HTMLElement, styles: Record<string, string>) {
  for (const [property, value] of Object.entries(styles)) {
    element.style.setProperty(property, value, "important");
  }
}
