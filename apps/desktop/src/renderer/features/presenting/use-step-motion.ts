import {
  CAMERA_TOP,
  CameraEntrance,
  cameraMotion,
  type CameraShot,
  type CameraTransform,
  cameraTransform,
  cameraView,
  type Keyframe,
  PageEntranceType,
  pageTransition,
  type PageTransition,
} from "@present/core";
import { type RefObject, useEffect, useRef } from "react";

import { CAMERA_EASING } from "#shared/features/page.contract";

import { LOAD_BAR_MS, type PageChange } from "./page-change-layer";
import { type PageLayouts, watchPageLayouts } from "./page-layouts";
import { nextPaint } from "./timing";

const GLIDE_MS = 600;
const FADE_MS = 300;
const PAGE_WAIT_MS = 3000;

type Layers = {
  picture: RefObject<HTMLImageElement | null>;
  pageChange: RefObject<PageChange | null>;
};

type StepMotion = Layers & { frames: Keyframe[]; index: number | null };

export function useStepMotion({ frames, index, picture, pageChange }: StepMotion) {
  const layouts = useRef<PageLayouts>(null);
  const shownIndex = useRef<number | null>(null);
  const settled = useRef<{ index: number; height: number } | null>(null);

  useEffect(() => {
    const watch = watchPageLayouts();
    layouts.current = watch;
    const off = watch.on((layout) => {
      const shown = settled.current;
      const frame = shown && frames[shown.index];
      if (!shown || frame?.page !== layout.page || layout.height === shown.height) return;
      settled.current = { index: shown.index, height: layout.height };
      void window.api.moveCamera(transformOf(frame.camera, layout.height), 0);
    });
    return () => {
      off();
      watch.stop();
    };
  }, [frames]);

  useEffect(() => {
    const controller = new AbortController();
    const watch = layouts.current;
    if (index === null) void window.api.showPage(null);
    else if (watch) {
      const from = shownIndex.current === index ? null : shownIndex.current;
      const interrupted = from !== null && settled.current === null;
      shownIndex.current = index;
      settled.current = null;
      const { signal } = controller;
      const layers = { picture, pageChange };
      void runMove({ frames, from, to: index, interrupted, layers, layouts: watch, signal }).then(
        (height) => {
          if (height === null || signal.aborted) return;
          settled.current = { index, height };
          watch.replay();
        },
      );
    }
    return () => controller.abort();
  }, [frames, index, picture, pageChange]);
}

type Move = {
  frames: Keyframe[];
  from: number | null;
  to: number;
  interrupted: boolean;
  layers: Layers;
  layouts: PageLayouts;
  signal: AbortSignal;
};

async function runMove(move: Move): Promise<number | null> {
  const { frames, from, to, interrupted, layers, layouts, signal } = move;
  const page = frames[to]?.page ?? null;
  const pageChange = layers.pageChange.current;
  pageChange?.clear();
  if (page === null) {
    void window.api.showPage(null);
    return null;
  }

  const motion = cameraMotion(frames, from, to);
  const transition = pageTransition(frames, from, to);
  if (transition && pageChange) {
    const arrival =
      transition.back || motion.entrance === CameraEntrance.Appear ? motion.to : CAMERA_TOP;
    const height = await changePage({ ...move, page, transition, arrival, pageChange });
    if (height === null || signal.aborted) return null;
    if (arrival !== motion.to) await moveCameraTo(motion.entrance, motion.to, height, move);
    return height;
  }

  void layouts.show(page);
  const layout = await layouts.wait(page, { until: () => true, signal });
  if (!layout || signal.aborted) return null;
  const start = motion.start ?? (interrupted && from !== null ? frames[from]?.camera : null);
  if (start) void window.api.moveCamera(transformOf(start, layout.height), 0);
  await moveCameraTo(motion.entrance, motion.to, layout.height, move);
  return layout.height;
}

type Change = Move & {
  page: string;
  transition: PageTransition;
  arrival: CameraShot;
  pageChange: PageChange;
};

async function changePage(change: Change): Promise<number | null> {
  if (change.transition.entrance.type === PageEntranceType.Load) return loadPage(change);
  const { transition, pageChange, signal } = change;
  const old = await window.api.capturePage();
  if (signal.aborted) return null;
  if (old !== null) await pageChange.cover(old);
  if (signal.aborted) return null;
  const arrived = await arrive(change, PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  const next = old === null ? null : await window.api.capturePage();
  if (signal.aborted) return null;
  if (old === null || next === null) {
    pageChange.clear();
    return arrived.height;
  }
  await pageChange.play(
    transition,
    transition.back ? { earlier: next, later: old } : { earlier: old, later: next },
  );
  return arrived.height;
}

async function loadPage(change: Change): Promise<number | null> {
  const { pageChange, signal } = change;
  const barFull = pageChange.load();
  const arrived = await arrive(change, LOAD_BAR_MS + PAGE_WAIT_MS);
  if (!arrived?.ready) return arrived?.height ?? null;
  await barFull;
  if (signal.aborted) return null;
  await pageChange.reveal();
  return arrived.height;
}

async function arrive(change: Change, timeoutMs: number) {
  const { page, arrival, pageChange, layouts, signal } = change;
  await layouts.show(page);
  const ready = await layouts.wait(page, { until: (layout) => layout.ready, timeoutMs, signal });
  if (signal.aborted) return null;
  if (!ready) pageChange.clear();
  const layout = ready ?? (await layouts.wait(page, { until: () => true, signal }));
  if (!layout || signal.aborted) return null;
  await window.api.moveCamera(transformOf(arrival, layout.height), 0);
  return { height: layout.height, ready: ready !== null };
}

async function moveCameraTo(entrance: CameraEntrance, to: CameraShot, height: number, move: Move) {
  const transform = transformOf(to, height);
  const picture = move.layers.picture.current;
  if (entrance === CameraEntrance.Fade && picture) {
    await fade(picture, transform, move.signal);
  } else {
    await window.api.moveCamera(transform, entrance === CameraEntrance.Glide ? GLIDE_MS : 0);
  }
}

function transformOf(shot: CameraShot, height: number): CameraTransform {
  return cameraTransform(cameraView(shot, height));
}

async function fade(picture: HTMLImageElement, transform: CameraTransform, signal: AbortSignal) {
  const src = await window.api.capturePage();
  if (signal.aborted) return;
  if (src === null) {
    await window.api.moveCamera(transform, 0);
    return;
  }
  picture.src = src;
  await picture.decode().catch(() => undefined);
  if (!signal.aborted) {
    picture.style.transition = "none";
    picture.style.opacity = "1";
    await nextPaint();
    if (!signal.aborted) {
      await window.api.moveCamera(transform, 0);
      await nextPaint();
    }
  }
  if (picture.src !== src) return;
  picture.style.transition = `opacity ${FADE_MS}ms ${CAMERA_EASING}`;
  picture.style.opacity = "0";
}
