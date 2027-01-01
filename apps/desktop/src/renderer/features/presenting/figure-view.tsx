import { frameIndex, present, PresentingInput, startPresenting } from "@present/core";
import { frameAt } from "@present/figure";
import { useEffectEvent, useLayoutEffect, useMemo, useState } from "react";

import { useDark } from "@/features/settings/use-dark";
import { PageLayer } from "@/features/slide/pages/page-layer";
import { useFigurePages } from "@/features/slide/pages/use-figure-pages";
import { Slide } from "@/features/slide/slide";
import { useFigure } from "@/features/slide/use-figure";
import { useTransport } from "@/features/slide/use-transport";

import { PresentingStage } from "./presenting-stage";

const OPENING_HOLD = 0.5;

export function FigureView({ text }: { text: string }) {
  const { figure } = useFigure(text);
  const [state, setState] = useState(() => startPresenting(figure.stepLengths.length));
  const { moment, isPlaying, isHolding, playStep, rest } = useTransport(figure);
  const { frames } = useFigurePages(figure);
  const step = frameIndex(state.position, frames.length);
  const cue = useMemo(() => (step === null ? null : { step }), [step]);
  useDark();

  const open = useEffectEvent(() => playStep(0, { hold: OPENING_HOLD }));
  useLayoutEffect(() => open(), []);

  const onInput = (input: PresentingInput) => {
    const isMoving = !state.askingToExit && input !== PresentingInput.Escape;
    const isNext = input === PresentingInput.Next;
    if (isMoving && isNext && isPlaying) {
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
          <Slide frame={frameAt(figure, moment)} className="relative bg-transparent" />
        </div>
      </div>
    </PresentingStage>
  );
}
