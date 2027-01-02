import type { Moment } from "@present/figure";
import { type RefObject, useEffect, useEffectEvent, useLayoutEffect, useRef } from "react";

import { headAt, momentAt, type Scale, xOf } from "../scale";

export type Zoom = { perSecond: number; hold: Hold | null };

export type Hold = { moment: Moment; offset?: number };

type ScrollOptions = {
  scale: Scale;
  moment: Moment;
  hold: Hold | null;
  isScrubbing: RefObject<boolean>;
  onZoom: (by: number, hold: Hold) => void;
};

const EDGE = 24;
const SHARE = 0.25;
const PINCH = 0.01;

export function useScroll({ scale, moment, hold, isScrubbing, onZoom }: ScrollOptions) {
  const { step, seconds } = moment;
  const view = useRef<HTMLDivElement>(null);
  const times = useRef<HTMLDivElement>(null);

  const xIn = ({ clientX }: { clientX: number }) =>
    clientX - (times.current?.getBoundingClientRect().left ?? 0);

  const roomFor = ({ clientWidth }: HTMLElement) => clientWidth - (times.current?.offsetLeft ?? 0);

  const follow = useEffectEvent((to: Moment) => {
    const { current } = view;
    if (!current || isScrubbing.current) return;
    const room = roomFor(current);
    const head = headAt(scale, to);
    const isSeen = head >= current.scrollLeft && head <= current.scrollLeft + room - EDGE;
    if (!isSeen) current.scrollLeft = head - room * SHARE;
  });
  useEffect(() => follow({ step, seconds }), [step, seconds]);

  const showRows = useEffectEvent((_step: number) => {
    const chosen = view.current?.querySelector<HTMLElement>("li[data-chosen]");
    if (chosen) scrollIntoView(chosen);
    else view.current?.scrollTo({ top: 0 });
  });
  useLayoutEffect(() => showRows(step), [step]);

  const keep = useEffectEvent(({ moment: held, offset }: Hold) => {
    const { current } = view;
    if (current) current.scrollLeft = headAt(scale, held) - (offset ?? roomFor(current) / 2);
  });
  useLayoutEffect(() => {
    if (hold) keep(hold);
  }, [hold]);

  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (scale.perSecond === 0 || (!event.ctrlKey && !event.metaKey)) return;
    event.preventDefault();
    const at = momentAt(scale, xIn(event));
    const length = scale.sections[at.step]?.length ?? 0;
    const held = { step: at.step, seconds: Math.min(at.seconds, length) };
    const offset = xOf(scale, held) - (view.current?.scrollLeft ?? 0);
    onZoom(Math.exp(-event.deltaY * PINCH), { moment: held, offset });
  });
  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    view.current?.addEventListener("wheel", (event) => onWheel(event), { passive: false, signal });
    return () => listeners.abort();
  }, []);

  return { view, times, xIn };
}

export function scrollIntoView(element: HTMLElement | null) {
  element?.scrollIntoView({ block: "nearest", inline: "nearest" });
}
