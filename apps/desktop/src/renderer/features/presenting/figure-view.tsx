import { type Presenting, present, PresentingInput, startPresenting } from "@present/core";
import { frameAt, imagesIn, type Moment } from "@present/figure";
import type { Presented } from "@shared/features/presenting/ipc";
import { useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useDark } from "@/features/settings/hooks/use-dark";
import { useFigure } from "@/features/slide/hooks/use-figure";
import { useImagesOf } from "@/features/slide/hooks/use-images";
import { useTransport } from "@/features/slide/hooks/use-transport";
import { useFigurePages } from "@/features/slide/pages/hooks/use-figure-pages";
import { PageLayer } from "@/features/slide/pages/page-layer";
import { Slide } from "@/features/slide/slide";

import { imagesReady } from "./images-ready";
import { pageReady } from "./page-ready";
import { PresentingStage } from "./presenting-stage";

const OPENING_HOLD = 0.5;

export function FigureView({ text, step }: Presented) {
  const { figure } = useFigure(text);
  const { stepLengths } = figure;
  const [first] = useState(() => startPresenting(stepLengths.length, step));
  const [state, setState] = useState<Presenting>(first);
  const start = openingMoment(first.position, stepLengths);
  const { moment, isPlaying, isHolding, playStep, rest } = useTransport(figure, stepLengths, start);
  const { frames } = useFigurePages(figure);
  const isBefore = isHolding && moment.step > 0;
  const shown = isBefore ? { step: moment.step - 1, seconds: Infinity } : moment;
  const cue = useMemo(() => ({ step: shown.step }), [shown.step]);
  const [hasImages, setHasImages] = useState(() => imagesIn(figure).length === 0);
  useImagesOf(figure);
  useDark();

  const open = useEffectEvent(() => playStep(start.step, { hold: -start.seconds }));
  const opening = useRef<AbortController>(null);
  const pageBefore = frames[start.step - 1]?.page ?? null;
  useLayoutEffect(() => {
    const { signal } = (opening.current = new AbortController());
    const images = imagesReady(figure).then(() => setHasImages(true));
    void Promise.all([pageReady(pageBefore, signal), images]).then(() => {
      if (!signal.aborted) open();
    });
    return () => opening.current?.abort();
  }, [figure, pageBefore]);

  const onInput = (input: PresentingInput) => {
    const isMoving = !state.askingToExit && input !== PresentingInput.Escape;
    const isNext = input === PresentingInput.Next;
    if (isMoving) opening.current?.abort();
    if (isMoving && isNext && (isPlaying || isHolding)) {
      if (isHolding) playStep(moment.step);
      else rest();
      return;
    }
    const next = present(state, input);
    setState(next);
    if (!isMoving || typeof next.position !== "number") return;
    if (isNext) playStep(next.position);
    else rest(next.position);
  };

  return (
    <PresentingStage state={state} onInput={onInput}>
      <div className="grid size-full place-items-center">
        <div className="relative w-[min(100vw,calc(100vh*16/9))]">
          <PageLayer frames={frames} cue={cue} />
          {hasImages && (
            <Slide frame={frameAt(figure, shown)} className="relative bg-transparent" />
          )}
        </div>
      </div>
    </PresentingStage>
  );
}

function openingMoment(step: number, lengths: readonly number[]): Moment {
  const isStillFirstStep = step === 0 && !lengths[0];
  return { step, seconds: isStillFirstStep ? 0 : -OPENING_HOLD };
}
