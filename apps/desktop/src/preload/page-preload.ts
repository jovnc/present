import type { CameraTransform } from "@present/core";
import { ipcRenderer } from "electron";

import {
  pageCameraChannel,
  pageLayoutChannel,
  pageMeasureChannel,
  SCREEN_HEIGHT_PX,
  SCREEN_WIDTH_PX,
} from "#shared/features/page.contract";

const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";
const SURROUND_SHADOWS =
  "0 0 0 1px rgb(0 0 0 / 6%), 0 6px 26px rgb(0 0 0 / 22%), 0 0 0 100000px #ececef";

let surround: HTMLElement | null = null;
let reportedHeight = 0;
let reportQueued = false;

ipcRenderer.on(pageCameraChannel, (_event, transform: CameraTransform, durationMs: number) =>
  moveCamera(transform, durationMs),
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

function moveCamera({ scale, x, y }: CameraTransform, durationMs: number) {
  const root = document.documentElement;
  surround ??= addSurround();
  setImportant(root, {
    transition: durationMs > 0 ? `transform ${durationMs}ms ${EASING}` : "none",
    transform: `translate(${(x / 100) * SCREEN_WIDTH_PX}px, ${(y / 100) * SCREEN_HEIGHT_PX}px) scale(${scale})`,
  });
  if (durationMs === 0) root.getBoundingClientRect();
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
  if (height === reportedHeight) return;
  reportedHeight = height;
  ipcRenderer.send(pageLayoutChannel, (height / SCREEN_HEIGHT_PX) * 100);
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
