import type { Figure } from "@present/figure";
import { useEffect, useState } from "react";

import type { PageLayerProps } from "@/features/slide/pages/page-layer";
import { useFigurePages } from "@/features/slide/pages/use-figure-pages";
import { useTransport } from "@/features/slide/use-transport";

const TYPING_PAUSE_MS = 500;

export function usePlayer(figure: Figure) {
  const { frames, playLengths } = useFigurePages(figure);
  const transport = useTransport(figure, playLengths);
  return { transport, page: useTypedPage({ frames, cue: transport.pageCue }) };
}

function useTypedPage(now: PageLayerProps): PageLayerProps {
  const [latest, setLatest] = useState(now);
  const [shown, setShown] = useState(now);

  if (latest.frames !== now.frames || latest.cue !== now.cue) {
    setLatest(now);
    const isEdit = latest.frames !== now.frames;
    if (!isEdit || [null, pageIn(shown)].includes(pageIn(now))) setShown(now);
  }

  useEffect(() => {
    const pause = setTimeout(() => setShown(latest), TYPING_PAUSE_MS);
    return () => clearTimeout(pause);
  }, [latest]);

  return shown;
}

function pageIn({ frames, cue }: PageLayerProps): string | null {
  return (cue && frames[cue.step]?.page) ?? null;
}
