import type { Drawn } from "@present/figure";

import { PageLayer, type PageLayerProps } from "@/features/slide/pages/page-layer";
import { Slide } from "@/features/slide/slide";
import { cn } from "@/lib/utils";

type SurfaceProps = {
  page: PageLayerProps;
  hasPage: boolean;
  isEnabled: boolean;
  frame: readonly Drawn[];
};

export function Surface({ page, hasPage, isEnabled, frame }: SurfaceProps) {
  return (
    <>
      <div
        className={cn(
          "absolute inset-0 rounded-md",
          hasPage && "shadow-[0_0_0_100vmax_var(--canvas)]",
        )}
      />
      <div className="relative overflow-hidden rounded-md shadow-md ring-1 ring-foreground/10">
        <PageLayer {...page} />
        <Slide frame={frame} className="relative bg-transparent" />
      </div>
      <div
        className={cn(
          "pointer-events-none absolute inset-0 rounded-md bg-canvas opacity-0 transition-opacity",
          !isEnabled &&
            "opacity-50 delay-500 group-has-[.cm-tooltip-autocomplete]/editor:opacity-0",
        )}
      />
    </>
  );
}
