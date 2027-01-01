import { present, PresentingInput, startPresenting } from "@present/core";
import { frameAt } from "@present/figure";
import { useEffectEvent, useLayoutEffect, useState } from "react";

import { useDark } from "@/features/settings/use-dark";
import { Slide } from "@/features/slide/slide";
import { useFigure } from "@/features/slide/use-figure";
import { useTransport } from "@/features/slide/use-transport";

import { PresentingStage } from "./presenting-stage";

const OPENING_HOLD = 0.5;

export function FigureView({ text }: { text: string }) {
  const { figure } = useFigure(text);
  const [state, setState] = useState(() => startPresenting(figure.stepLengths.length));
  const { moment, isPlaying, isHolding, playStep, rest } = useTransport(figure);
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
      <div className="grid size-full place-items-center bg-black">
        <Slide frame={frameAt(figure, moment)} className="w-[min(100vw,calc(100vh*16/9))]" />
      </div>
    </PresentingStage>
  );
}
