import type { Figure } from "@present/figure";
import { useEffect, useState } from "react";

import { useTransport } from "@/features/slide/hooks/use-transport";
import { useFigurePages } from "@/features/slide/pages/hooks/use-figure-pages";
import type { PageLayerProps } from "@/features/slide/pages/page-layer";

const TYPING_PAUSE_MS = 500;

export function usePlayer(figure: Figure) {
  const { frames, playLengths } = useFigurePages(figure);
  const transport = useTransport(figure, playLengths);
  return { transport, page: useTypedPage({ frames, cue: transport.pageCue }) };
}

function useTypedPage(now: PageLayerProps): PageLayerProps {
  const [latest, setLatest] = useState(now);
  const [pausedOn, setPausedOn] = useState(now);
  const [shown, setShown] = useState(now);

  if (latest.frames !== now.frames || latest.cue !== now.cue) {
    setLatest(now);
    const isEdit = latest.frames !== now.frames;
    if (!isEdit || [null, pageIn(shown)].includes(pageIn(now))) setShown(now);
  } else if (pausedOn === latest && shown !== latest) {
    setShown(latest);
  }

  // This can land after a newer edit, so it only says which page typing paused on.
  useEffect(() => {
    const pause = setTimeout(() => setPausedOn(latest), TYPING_PAUSE_MS);
    return () => clearTimeout(pause);
  }, [latest]);

  return shown;
}

function pageIn({ frames, cue }: PageLayerProps): string | null {
  return frames[cue.step]?.page ?? null;
}
