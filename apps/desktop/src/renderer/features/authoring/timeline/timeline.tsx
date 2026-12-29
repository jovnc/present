import { type Figure, tracksOf } from "@present/figure";
import { type PointerEvent, type ReactNode, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";

import type { SelectionState } from "../use-selection";
import { stepShowing } from "./lanes";
import { Lines } from "./lines";
import { Resizer } from "./resizer";
import { Ruler } from "./ruler";
import { headAt, momentAt, scaleOf, stepAt, TAIL } from "./scale";
import { type Carried, Scenes } from "./scenes";
import { StepMenu } from "./step-menu";
import { TimelineHeader } from "./timeline-header";
import { Tracks } from "./tracks";
import { type Hold, useScroll, type Zoom } from "./use-scroll";
import type { Transport } from "./use-transport";

type TimelineProps = {
  figure: Figure;
  transport: Transport;
  selection: SelectionState;
  isEnabled: boolean;
  isOpen: boolean;
  zoom: Zoom;
  menu: ReactNode;
  onZoom: (by: number, hold: Hold) => void;
  onAddStep: () => void;
  onMoveStep: (from: number, to: number) => void;
  onRemoveStep: (step: number) => void;
};

const HEIGHT = { share: 0.34, least: 150, usual: 340, mostShare: 0.7 };

export function Timeline({ figure, transport, selection, zoom, ...props }: TimelineProps) {
  const t = useTranslations("Authoring.timeline");
  const { isEnabled, isOpen, onZoom } = props;
  const { moment } = transport;
  const { selected, select, toggle } = selection;
  const [height, setHeight] = useState(() =>
    Math.min(HEIGHT.usual, window.innerHeight * HEIGHT.share),
  );
  const perSecond = isOpen ? zoom.perSecond : 0;
  const resize = (to: number) =>
    setHeight(Math.min(window.innerHeight * HEIGHT.mostShare, Math.max(HEIGHT.least, to)));

  const { stepLengths } = figure;
  const scale = useMemo(() => scaleOf(stepLengths, perSecond), [stepLengths, perSecond]);
  const tracks = useMemo(() => tracksOf(figure), [figure]);
  const head = headAt(scale, moment);
  const isScrubbing = useRef(false);
  const [stepAsked, setStepAsked] = useState<number | null>(null);
  const [carried, setCarried] = useState<Carried | null>(null);
  const { hold } = zoom;
  const { view, times, xIn } = useScroll({ scale, moment, hold, isScrubbing, onZoom });

  const pick = (target: EventTarget, isAdding = false) => {
    const [row = -1, order = -1] = (dataOf(target, "bar") ?? "").split(" ").map(Number);
    const bar = tracks[row]?.plays[order];
    const track = tracks[Number(dataOf(target, "track") ?? -1)];
    if (bar) {
      if (bar.step !== moment.step || transport.isPlaying) transport.rest(bar.step);
      select(bar.objects);
    } else if (track && isAdding) toggle(track.objects);
    else if (track) {
      const step = stepShowing(track, moment.step);
      if (step !== moment.step || !transport.isAtRest) transport.rest(step);
      select(track.objects);
    }
    return Boolean(bar ?? track);
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    const { target, currentTarget, button, pointerId } = event;
    if (button !== 0) return;
    if (isEnabled && pick(target, event.shiftKey || event.metaKey)) return;
    const time = dataOf(target, "time");
    if (time === undefined) return;
    if (time !== "ruler") select([]);
    isScrubbing.current = true;
    transport.show(momentAt(scale, xIn(event)));
    currentTarget.setPointerCapture(pointerId);
  };

  return (
    <section
      aria-label={t("title")}
      className="relative col-span-2 flex max-h-[70vh] min-w-0 flex-col border-t bg-background"
      style={{ height: isOpen ? height : undefined }}
    >
      {isOpen && <Resizer height={height} onResize={resize} />}
      <TimelineHeader figure={figure} transport={transport} isOpen={isOpen} />
      <ContextMenu>
        <ContextMenuTrigger
          ref={view}
          role="application"
          aria-label={t("title")}
          className="relative min-h-0 flex-1 scroll-pl-42 [scrollbar-width:thin] overflow-auto"
          onPointerDown={press}
          onPointerMove={(event) => {
            if (isScrubbing.current) transport.show(momentAt(scale, xIn(event)));
          }}
          onPointerUp={() => {
            isScrubbing.current = false;
          }}
          onPointerCancel={() => {
            isScrubbing.current = false;
          }}
          onFocus={(event) => {
            if (isEnabled && event.target.matches(":focus-visible")) pick(event.target);
          }}
          onDragOver={(event) => {
            if (!carried) return;
            event.preventDefault();
            const to = stepAt(scale, xIn(event));
            if (to !== carried.to) setCarried({ ...carried, to });
          }}
          onDrop={() => {
            if (carried && carried.to !== carried.from) props.onMoveStep(carried.from, carried.to);
          }}
          onContextMenu={(event) => {
            const asked = dataOf(event.target, "step");
            setStepAsked(asked === undefined ? null : Number(asked));
            const isAsked = asked !== undefined || (isEnabled && pick(event.target));
            if (!isEnabled || !isAsked) event.preventBaseUIHandler();
          }}
        >
          <div className="relative flex min-h-full w-max min-w-full flex-col">
            <div className="sticky top-0 z-30 flex border-b bg-background">
              {isOpen && (
                <div className="sticky left-0 z-10 w-42 shrink-0 border-r bg-background" />
              )}
              <div ref={times} className="grow" style={{ minWidth: scale.width + TAIL }}>
                <Scenes
                  figure={figure}
                  scale={scale}
                  step={moment.step}
                  isEnabled={isEnabled}
                  onShow={transport.rest}
                  onPlay={transport.playStep}
                  onAdd={props.onAddStep}
                  carried={carried}
                  onCarry={setCarried}
                  onRemove={props.onRemoveStep}
                />
                {isOpen && (
                  <div className="relative">
                    <Ruler scale={scale} />
                    {transport.canPlay && (
                      <span
                        data-playhead
                        className="pointer-events-none absolute top-1 bottom-0 w-2.5 -translate-x-1/2 rounded-t-sm rounded-b-full bg-foreground"
                        style={{ left: head + 0.5 }}
                      />
                    )}
                  </div>
                )}
              </div>
            </div>
            {isOpen && (
              <>
                <Tracks tracks={tracks} scale={scale} selected={selected} />
                <div data-time className="ml-42 min-h-4 grow" />
                <Lines scale={scale} head={transport.canPlay ? head : null} />
              </>
            )}
          </div>
        </ContextMenuTrigger>
        {stepAsked === null ? (
          props.menu
        ) : (
          <StepMenu
            step={stepAsked}
            lengths={figure.stepLengths}
            onPlay={transport.playStep}
            onMove={props.onMoveStep}
            onRemove={props.onRemoveStep}
          />
        )}
      </ContextMenu>
    </section>
  );
}

function dataOf(target: EventTarget, name: string): string | undefined {
  const holder = target instanceof Element ? target.closest(`[data-${name}]`) : null;
  return holder?.getAttribute(`data-${name}`) ?? undefined;
}
