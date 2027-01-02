import {
  CameraEntrance,
  type CameraShot,
  cameraTransform,
  type Keyframe,
  PageEntranceType,
  type PageTransition,
  type StepMove,
  stepMove,
} from "@present/core";

import { FADE_MS, GLIDE_MS, playCamera } from "./camera-motion";
import type { PageLayouts } from "./page-layouts";
import {
  LOAD_BAR_MS,
  type PageTransitionPlayer,
  type PictureEntrance,
  REVEAL_MS,
  SLIDE_MS,
} from "./page-transition";

export const PAGE_WAIT_MS = 3000;

const PAGE_MS: Record<PageEntranceType, number> = {
  [PageEntranceType.Slide]: SLIDE_MS,
  [PageEntranceType.Push]: SLIDE_MS,
  [PageEntranceType.Load]: LOAD_BAR_MS + REVEAL_MS,
};
const CAMERA_MS: Record<CameraEntrance, number> = {
  [CameraEntrance.Glide]: GLIDE_MS,
  [CameraEntrance.Fade]: FADE_MS,
  [CameraEntrance.Appear]: 0,
};

type Stage = {
  plain: HTMLElement;
  layouts: PageLayouts;
  pageTransition: PageTransitionPlayer;
  signal: AbortSignal;
};

type Arrival = Stage & { leaving: string | null; page: string; start: CameraShot };

type StepMotion = Stage & {
  leaving: string | null;
  page: string | null;
  move: StepMove;
  picture: HTMLImageElement;
};

export function motionSeconds(frames: Keyframe[]): number[] {
  return frames.map((_, index) => {
    if (index === 0) return 0;
    const { transition, start, to, entrance } = stepMove(frames, index - 1, index, false);
    const camera = transition && start === to ? 0 : CAMERA_MS[entrance];
    return ((transition ? PAGE_MS[transition.entrance.type] : 0) + camera) / 1000;
  });
}

export async function playStep({
  leaving,
  page,
  move,
  picture,
  ...stage
}: StepMotion): Promise<number | null> {
  const { plain, layouts, pageTransition, signal } = stage;
  pageTransition.clear();
  if (page === null) {
    plain.hidden = false;
    void window.api.showPage(null);
    return null;
  }

  if (move.transition) {
    const height = await transitionPage(move.transition, {
      ...stage,
      leaving,
      page,
      start: move.start,
    });
    if (height === null || signal.aborted) return null;
    if (move.start !== move.to) {
      await playCamera(move.entrance, cameraTransform(move.to, height), picture, signal);
    }
    return height;
  }

  void layouts.show(page, signal);
  const layout = await layouts.wait(page, { until: () => true, signal });
  if (!layout || signal.aborted) return null;
  const { height } = layout;
  if (move.start) void window.api.moveCamera(cameraTransform(move.start, height), 0);
  await playCamera(move.entrance, cameraTransform(move.to, height), picture, signal);
  if (signal.aborted) return null;
  plain.hidden = true;
  return height;
}

export async function cutTo(step: Omit<StepMotion, "leaving">): Promise<void> {
  const { page, layouts } = step;
  const signal = page === null ? step.signal : untilIssue(page, step.signal);
  const height = await playStep({ ...step, signal, leaving: null });
  if (page === null || height === null) return;
  await layouts.wait(page, {
    until: (layout) => layout.ready,
    timeoutMs: PAGE_WAIT_MS,
    signal,
  });
}

export function untilIssue(page: string, signal: AbortSignal): AbortSignal {
  const issue = new AbortController();
  const off = window.api.onPageIssue((found) => {
    if (found.page === page && found.code !== null) issue.abort();
  });
  const ended = AbortSignal.any([signal, issue.signal]);
  ended.addEventListener("abort", off, { once: true });
  return ended;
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
  const { plain, leaving, pageTransition, signal } = arrival;
  const old = leaving === null ? null : await window.api.capturePage();
  if (signal.aborted) return null;
  const isCovered = leaving === null || old !== null;
  if (isCovered) await pageTransition.cover(old, signal);
  if (signal.aborted) return null;
  plain.hidden = true;
  const arrived = await arrive(arrival, PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  const next = isCovered ? await window.api.capturePage() : null;
  if (signal.aborted) return null;
  if (next === null) {
    pageTransition.clear();
    return arrived.height;
  }
  const pictures =
    back && old !== null ? { earlier: next, later: old } : { earlier: old, later: next };
  await pageTransition.play({ entrance, back, ...pictures }, signal);
  return arrived.height;
}

async function loadPage(arrival: Arrival): Promise<number | null> {
  const { plain, pageTransition, signal } = arrival;
  const barFull = pageTransition.load();
  plain.hidden = true;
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
  await layouts.show(page, signal);
  const ready = await layouts.wait(page, { until: (layout) => layout.ready, timeoutMs, signal });
  if (signal.aborted) return null;
  if (!ready) pageTransition.clear();
  const layout = ready ?? (await layouts.wait(page, { until: () => true, signal }));
  if (!layout || signal.aborted) return null;
  await window.api.moveCamera(cameraTransform(start, layout.height), 0);
  return { height: layout.height, ready: ready !== null };
}
