import { type Box, cameraView, moveView, viewTransform, zoomView } from "@present/core";
import type { Figure } from "@present/figure";
import { type RefObject, useEffect, useEffectEvent, useRef } from "react";

import type { Transport } from "@/features/slide/hooks/use-transport";
import { targetShowing } from "@/features/slide/pages/figure-frames";
import { usePageHeight } from "@/features/slide/pages/hooks/use-page-height";
import type { PageLayerProps } from "@/features/slide/pages/page-layer";

import type { PageActions } from "../../model/hooks/use-page-actions";
import type { SelectionState } from "../../model/hooks/use-selection";

export type PageProps = { pages: PageActions };

type PageScrollOptions = PageProps & {
  figure: Figure;
  transport: Transport;
  selection: SelectionState;
  page: PageLayerProps;
  isEnabled: boolean;
  onBegin: () => void;
};

type Scrolling = {
  figure: Figure;
  step: number;
  page: string;
  start: Box;
  view: Box;
  isDone: boolean;
};

const PAUSE_MS = 300;
const PINCH = 0.01;
const MOST_PINCHED = 20;
const MODIFIERS = new Set(["Alt", "Control", "Meta", "Shift"]);

export function usePageScroll(slide: RefObject<HTMLElement | null>, options: PageScrollOptions) {
  const { figure, transport, selection, isEnabled, pages, onBegin } = options;
  const { step } = transport.moment;
  const heightOf = usePageHeight();
  const scrolling = useRef<Scrolling>(null);

  const begin = (): Scrolling | null => {
    const shown = options.page.frames[step];
    const canScroll = isEnabled && !transport.isPlaying && selection.page !== null;
    const page = shown?.page;
    const height = canScroll && page ? heightOf(page) : null;
    if (!page || height === null) return null;
    onBegin();
    const start = cameraView(shown.camera, height);
    return { figure, step, page, start, view: start, isDone: false };
  };

  const onWheel = useEffectEvent((event: WheelEvent, slideBox: DOMRect): boolean => {
    const current = (scrolling.current ??= begin());
    if (!current) return false;
    event.preventDefault();
    const pageHeight = heightOf(current.page);
    if (current.isDone || pageHeight === null) return true;
    const { left, top, width, height } = slideBox;
    if (event.ctrlKey || event.metaKey) {
      const pinched = Math.min(Math.max(-event.deltaY, -MOST_PINCHED), MOST_PINCHED);
      const around = { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
      current.view = zoomView(current.view, Math.exp(pinched * PINCH), around, pageHeight);
    } else {
      const by = { x: event.deltaX / width, y: event.deltaY / height };
      current.view = moveView(current.view, by, pageHeight);
    }
    void window.api.moveCamera(viewTransform(current.view), 0);
    return true;
  });

  const finish = useEffectEvent(() => {
    const current = scrolling.current;
    if (!current || current.isDone) return;
    current.isDone = true;
    const pageHeight = heightOf(current.page);
    if (pageHeight === null || current.figure !== figure) return;
    const before = targetShowing(current.start, pageHeight);
    const after = targetShowing(current.view, pageHeight);
    const isMoved = JSON.stringify(before) !== JSON.stringify(after);
    if (isMoved && pages.aim(after, current.step)) return;
    void window.api.moveCamera(viewTransform(current.start), 0);
  });

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    let pause: ReturnType<typeof setTimeout> | undefined;
    slide.current?.addEventListener(
      "wheel",
      (event) => {
        const { current } = slide;
        if (!current || !onWheel(event, current.getBoundingClientRect())) return;
        clearTimeout(pause);
        pause = setTimeout(() => {
          finish();
          scrolling.current = null;
        }, PAUSE_MS);
      },
      { passive: false, signal },
    );
    // A press can change the step or undo, and a trackpad keeps scrolling for a while after it.
    window.addEventListener("pointerdown", () => finish(), { capture: true, signal });
    window.addEventListener(
      "keydown",
      ({ key }) => {
        if (!MODIFIERS.has(key)) finish();
      },
      { capture: true, signal },
    );
    return () => {
      listeners.abort();
      clearTimeout(pause);
    };
  }, [slide]);
}
