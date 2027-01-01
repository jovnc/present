import {
  type CameraShot,
  cameraTransform,
  PageEntranceType,
  type PageTransition,
  type StepMove,
} from "@present/core";

import { playCamera } from "./camera-motion";
import type { PageLayouts } from "./page-layouts";
import { LOAD_BAR_MS, type PageTransitionPlayer, type PictureEntrance } from "./page-transition";

const PAGE_WAIT_MS = 3000;

type Stage = { layouts: PageLayouts; pageTransition: PageTransitionPlayer; signal: AbortSignal };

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
  const { layouts, pageTransition, signal } = stage;
  pageTransition.clear();
  if (page === null) {
    void window.api.showPage(null);
    return null;
  }

  if (move.transition) {
    const height = await transitionPage(move.transition, { ...stage, page, start: move.start });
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

function transitionPage(
  { entrance, back }: PageTransition,
  arrival: Arrival,
): Promise<number | null> {
  switch (entrance.type) {
    case PageEntranceType.Load:
      return loadPage(arrival);
    case PageEntranceType.Slide:
    case PageEntranceType.Push:
      break;
  }
  return transitionPictures(entrance, back, arrival);
}

async function transitionPictures(
  entrance: PictureEntrance,
  back: boolean,
  arrival: Arrival,
): Promise<number | null> {
  const { pageTransition, signal } = arrival;
  const old = await window.api.capturePage();
  if (signal.aborted) return null;
  if (old !== null) await pageTransition.cover(old, signal);
  if (signal.aborted) return null;
  const arrived = await arrive(arrival, PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  const next = old === null ? null : await window.api.capturePage();
  if (signal.aborted) return null;
  if (old === null || next === null) {
    pageTransition.clear();
    return arrived.height;
  }
  const pictures = back ? { earlier: next, later: old } : { earlier: old, later: next };
  await pageTransition.play({ entrance, back, ...pictures }, signal);
  return arrived.height;
}

async function loadPage(arrival: Arrival): Promise<number | null> {
  const { pageTransition, signal } = arrival;
  const barFull = pageTransition.load();
  const arrived = await arrive(arrival, LOAD_BAR_MS + PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  await barFull;
  if (signal.aborted) return null;
  await pageTransition.reveal(signal);
  return arrived.height;
}

async function arrive(
  { page, start, layouts, pageTransition, signal }: Arrival,
  timeoutMs: number,
) {
  await layouts.show(page);
  const ready = await layouts.wait(page, { until: (layout) => layout.ready, timeoutMs, signal });
  if (signal.aborted) return null;
  if (!ready) pageTransition.clear();
  const layout = ready ?? (await layouts.wait(page, { until: () => true, signal }));
  if (!layout || signal.aborted) return null;
  await window.api.moveCamera(cameraTransform(start, layout.height), 0);
  return { height: layout.height, ready: ready !== null };
}
