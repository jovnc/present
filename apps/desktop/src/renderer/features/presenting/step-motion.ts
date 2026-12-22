import {
  type CameraShot,
  cameraTransform,
  PageEntranceType,
  type PageTransition,
  type StepMove,
} from "@present/core";

import { playCamera } from "./camera-motion";
import { LOAD_BAR_MS, type PageChange, type PictureEntrance } from "./page-change";
import type { PageLayouts } from "./page-layouts";

const PAGE_WAIT_MS = 3000;

type Stage = { layouts: PageLayouts; pageChange: PageChange; signal: AbortSignal };

type Arrival = Stage & { page: string; start: CameraShot };

type StepMotion = Stage & {
  page: string | null;
  move: StepMove;
  picture: HTMLImageElement;
};

export async function playStep({
  page,
  move,
  picture,
  ...stage
}: StepMotion): Promise<number | null> {
  const { layouts, pageChange, signal } = stage;
  pageChange.clear();
  if (page === null) {
    void window.api.showPage(null);
    return null;
  }

  if (move.transition) {
    const height = await changePage(move.transition, { ...stage, page, start: move.start });
    if (height === null || signal.aborted) return null;
    if (move.start !== move.to) {
      await playCamera(move.entrance, cameraTransform(move.to, height), picture, signal);
    }
    return height;
  }

  void layouts.show(page);
  const layout = await layouts.wait(page, { until: () => true, signal });
  if (!layout || signal.aborted) return null;
  const { height } = layout;
  if (move.start) void window.api.moveCamera(cameraTransform(move.start, height), 0);
  await playCamera(move.entrance, cameraTransform(move.to, height), picture, signal);
  return height;
}

function changePage({ entrance, back }: PageTransition, arrival: Arrival): Promise<number | null> {
  switch (entrance.type) {
    case PageEntranceType.Load:
      return loadPage(arrival);
    case PageEntranceType.Slide:
    case PageEntranceType.Push:
      break;
  }
  return changePictures(entrance, back, arrival);
}

async function changePictures(
  entrance: PictureEntrance,
  back: boolean,
  arrival: Arrival,
): Promise<number | null> {
  const { pageChange, signal } = arrival;
  const old = await window.api.capturePage();
  if (signal.aborted) return null;
  if (old !== null) await pageChange.cover(old, signal);
  if (signal.aborted) return null;
  const arrived = await arrive(arrival, PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  const next = old === null ? null : await window.api.capturePage();
  if (signal.aborted) return null;
  if (old === null || next === null) {
    pageChange.clear();
    return arrived.height;
  }
  const pictures = back ? { earlier: next, later: old } : { earlier: old, later: next };
  await pageChange.play({ entrance, back, ...pictures }, signal);
  return arrived.height;
}

async function loadPage(arrival: Arrival): Promise<number | null> {
  const { pageChange, signal } = arrival;
  const barFull = pageChange.load();
  const arrived = await arrive(arrival, LOAD_BAR_MS + PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  await barFull;
  if (signal.aborted) return null;
  await pageChange.reveal(signal);
  return arrived.height;
}

async function arrive({ page, start, layouts, pageChange, signal }: Arrival, timeoutMs: number) {
  await layouts.show(page);
  const ready = await layouts.wait(page, { until: (layout) => layout.ready, timeoutMs, signal });
  if (signal.aborted) return null;
  if (!ready) pageChange.clear();
  const layout = ready ?? (await layouts.wait(page, { until: () => true, signal }));
  if (!layout || signal.aborted) return null;
  await window.api.moveCamera(cameraTransform(start, layout.height), 0);
  return { height: layout.height, ready: ready !== null };
}
