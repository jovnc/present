import { type Figure, frameAt, pageAt, pageTitle } from "@present/figure";
import { Globe } from "lucide-react";
import { memo } from "react";

import { Slide } from "@/features/slide/slide";

type ThumbnailProps = { figure: Figure; step: number };

export const Thumbnail = memo(function Thumbnail({ figure, step }: ThumbnailProps) {
  const showing = pageAt(figure, step);
  return (
    <span aria-hidden className="relative block">
      {showing && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-tight text-muted-foreground">
          <Globe className="size-3.5" />
          <span className="max-w-full truncate">{pageTitle(showing.page.name)}</span>
        </span>
      )}
      <Slide
        frame={frameAt(figure, { step, seconds: Infinity })}
        className="relative bg-transparent"
      />
    </span>
  );
});
