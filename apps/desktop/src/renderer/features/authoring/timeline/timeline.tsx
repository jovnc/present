import { type Figure, type Moment, type Play, playsOf, tracksOf } from "@present/figure";
import { type PointerEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import { useSettings } from "@/features/settings/hooks/use-settings";
import type { Transport } from "@/features/slide/hooks/use-transport";

import type { PlayActions } from "../model/hooks/use-play-actions";
import { type SelectionState, Target } from "../model/hooks/use-selection";
import type { StepActions } from "../model/hooks/use-step-actions";
import { HeadAndTimes } from "./head-and-times";
import { Grip, useBarDrag } from "./hooks/use-bar-drag";
import { type Hold, useScroll, type Zoom } from "./hooks/use-scroll";
import { Lines } from "./lines";
import { Resizer } from "./resizer";
import { Ruler } from "./ruler";
import { headAt, momentAt, scaleOf, stepAt, TAIL } from "./scale";
import { type Carried, Scenes } from "./scenes";
import { StepMenu } from "./step-menu";
import { TimelineHeader } from "./timeline-header";
import { Tracks } from "./tracks";

type TimelineProps = {
  figure: Figure;
  transport: Transport;
  selection: SelectionState;
  isEnabled: boolean;
  zoom: Zoom;
  actions: PlayActions;
  menu: ReactNode;
  stepActions: (step: number) => StepActions;
  onZoom: (by: number, hold: Hold) => void;
  onPickAnimation: () => void;
  onAddStep: (after: number) => void;
  onMoveStep: (from: number, to: number) => void;
  onRemoveStep: (step: number) => void;
  onRefuse: (isRefused: boolean) => void;
  onPreview: (preview: Figure | null) => void;
};

const HEIGHT = { share: 0.34, least: 150, usual: 340, mostShare: 0.7 };

export function Timeline({ figure, transport, selection, zoom, ...props }: TimelineProps) {
  const t = useTranslations("Authoring.timeline");
  const { isEnabled, actions, onPreview, onZoom } = props;
  const { moment } = transport;
  const { selected, play, pickPlay, pickStep, select, toggle } = selection;
  const { showTimeline: isOpen } = useSettings();
  const [height, setHeight] = useState(() =>
    Math.min(HEIGHT.usual, window.innerHeight * HEIGHT.share),
  );
  const perSecond = isOpen ? zoom.perSecond : 0;
  const resize = (to: number) =>
    setHeight(Math.min(window.innerHeight * HEIGHT.mostShare, Math.max(HEIGHT.least, to)));

  const { shown, ...drag } = useBarDrag({
    figure,
    marksIn: (step) => marksIn(figure, play, step, moment),
    onRefuse: props.onRefuse,
    onFinish: actions.finish,
  });
  const preview = shown?.retimed?.figure ?? null;
  const into = shown && shown.timing.step !== play?.step ? shown.timing.step : null;
  useEffect(() => onPreview(preview), [onPreview, preview]);

  const lengths = shown?.lengths ?? figure.stepLengths;
  const scale = useMemo(() => scaleOf(lengths, perSecond), [lengths, perSecond]);
  const drawn = preview ?? figure;
  const tracks = useMemo(() => tracksOf(figure, moment.step, drawn), [figure, moment.step, drawn]);
  const head = headAt(scale, moment);
  const isScrubbing = useRef(false);
  const [stepAsked, setStepAsked] = useState<number | null>(null);
  const [carried, setCarried] = useState<Carried | null>(null);
  const { hold } = zoom;
  const { view, times, xIn } = useScroll({ scale, moment, hold, isScrubbing, onZoom });

  const addStep = () => props.onAddStep(figure.stepLengths.length - 1);

  const pick = (target: EventTarget, isAdding = false) => {
    const [row = -1, order = -1] = (dataOf(target, "bar") ?? "").split(" ").map(Number);
    const bar = tracks[row]?.plays[order];
    const track = tracks[Number(dataOf(target, "track") ?? -1)];
    if (bar) {
      if (bar.step !== moment.step || transport.isPlaying) transport.rest(bar.step);
      pickPlay(bar);
      props.onPickAnimation();
    } else if (track && isAdding) toggle(track.objects);
    else if (track) {
      if (!transport.isAtRest) transport.rest();
      select(track.objects);
    }
    return { bar, isPicked: Boolean(bar ?? track) };
  };

  const press = (event: PointerEvent<HTMLElement>) => {
    const { target, currentTarget, button, pointerId } = event;
    if (button !== 0) return;
    const bar = isEnabled && pick(target, event.shiftKey || event.metaKey).bar;
    const time = dataOf(target, "time");
    if (bar) drag.start(bar, gripOf(target), scale, xIn(event));
    else if (time !== undefined) {
      if (time !== "ruler") select([]);
      isScrubbing.current = true;
      transport.show(momentAt(scale, xIn(event)));
    } else {
      if (target !== currentTarget && !isPart(target)) select([]);
      return;
    }
    currentTarget.setPointerCapture(pointerId);
  };

  return (
    <section
      aria-label={t("title")}
      className="relative col-start-2 flex max-h-[70vh] min-w-0 flex-col border-t bg-sidebar"
      style={{ height: isOpen ? height : undefined }}
    >
      {isOpen && <Resizer height={height} onResize={resize} />}
      <TimelineHeader
        figure={figure}
        transport={transport}
        isOpen={isOpen}
        isEnabled={isEnabled}
        onAddStep={addStep}
      />
      <ContextMenu>
        <ContextMenuTrigger
          ref={view}
          role="application"
          aria-label={t("title")}
          className="relative min-h-0 flex-1 scroll-pl-42 [scrollbar-width:thin] overflow-auto"
          onPointerDown={press}
          onPointerMove={(event) => {
            if (isScrubbing.current) transport.show(momentAt(scale, xIn(event)));
            else drag.move(scale, xIn(event));
          }}
          onPointerUp={() => {
            isScrubbing.current = false;
            drag.release();
          }}
          onPointerCancel={() => {
            isScrubbing.current = false;
            drag.cancel();
          }}
          onKeyDown={(event) => {
            if (!shown) return;
            event.preventDefault();
            event.stopPropagation();
            if (event.key === "Escape") drag.cancel();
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
            const isAsked = asked !== undefined || (isEnabled && pick(event.target).isPicked);
            if (!isEnabled || !isAsked) event.preventBaseUIHandler();
          }}
        >
          <div className="relative flex min-h-full w-max min-w-full flex-col">
            <div className="sticky top-0 z-30 flex border-b bg-sidebar">
              {isOpen && <div className="sticky left-0 z-10 w-42 shrink-0 border-r bg-sidebar" />}
              <div ref={times} className="grow" style={{ minWidth: scale.width + TAIL }}>
                <Scenes
                  figure={figure}
                  scale={scale}
                  playLengths={transport.playLengths}
                  step={into ?? moment.step}
                  isEnabled={isEnabled}
                  isPicked={selection.target === Target.Step}
                  onPick={(step) => {
                    transport.rest(step);
                    pickStep();
                  }}
                  onPlay={transport.playStep}
                  carried={carried}
                  onCarry={setCarried}
                  onRemove={props.onRemoveStep}
                />
                {isOpen && (
                  <div className="relative">
                    <Ruler scale={scale} />
                    {transport.canPlay && (
                      <HeadAndTimes scale={scale} head={head} dragged={shown?.timing ?? null} />
                    )}
                  </div>
                )}
              </div>
            </div>
            {isOpen && (
              <>
                <Tracks
                  tracks={tracks}
                  step={moment.step}
                  scale={scale}
                  selected={selected}
                  play={shown?.retimed?.play ?? play}
                />
                <div className="flex min-h-4 grow">
                  <div className="sticky left-0 z-20 w-42 shrink-0 border-r bg-sidebar" />
                  <div data-time className="grow" />
                </div>
                <Lines
                  scale={scale}
                  into={into}
                  head={transport.canPlay ? head : null}
                  mark={shown?.mark == null ? null : { ...shown.timing, seconds: shown.mark }}
                />
              </>
            )}
          </div>
        </ContextMenuTrigger>
        {stepAsked === null ? props.menu : <StepMenu actions={props.stepActions(stepAsked)} />}
      </ContextMenu>
    </section>
  );
}

function marksIn(figure: Figure, play: Play | null, step: number, moment: Moment): number[] {
  const others = playsOf(figure).filter(
    (each) => each.step === step && each.source !== play?.source,
  );
  const isHeadHere = moment.step === step && moment.seconds !== Infinity;
  return [
    0,
    ...others.flatMap(({ start, end }) => [start, end]),
    ...(isHeadHere ? [moment.seconds] : []),
  ];
}

function isPart(target: EventTarget): boolean {
  return target instanceof Element && target.closest("button, [data-step]") !== null;
}

function gripOf(target: EventTarget): Grip {
  const edge = dataOf(target, "edge");
  return edge === Grip.Start || edge === Grip.End ? edge : Grip.Whole;
}

function dataOf(target: EventTarget, name: string): string | undefined {
  const holder = target instanceof Element ? target.closest(`[data-${name}]`) : null;
  return holder?.getAttribute(`data-${name}`) ?? undefined;
}
