import { type Drawn, hasTypedWords } from "@present/figure";

import { PageLayer, type PageLayerProps } from "@/features/slide/pages/page-layer";
import { Slide } from "@/features/slide/slide";
import { cn } from "@/lib/utils";

type SurfaceProps = {
  page: PageLayerProps;
  hasPage: boolean;
  isEnabled: boolean;
  frame: readonly Drawn[];
  edited: Drawn | undefined;
};

export function Surface({ page, hasPage, isEnabled, frame, edited }: SurfaceProps) {
  const typed = edited && hasTypedWords(edited.object) ? edited : null;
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
        <Slide
          frame={typed ? frame.map((each) => (each === typed ? wordless(each) : each)) : frame}
          className="relative bg-transparent"
        />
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

function wordless(drawn: Drawn) {
  return { ...drawn, look: { ...drawn.look, text: "" }, blends: {} };
}
