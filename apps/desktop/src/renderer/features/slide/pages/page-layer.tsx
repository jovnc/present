import type { Keyframe } from "@present/core";
import { useRef } from "react";
import { useTranslations } from "use-intl";

import type { PageTransitionPlayer } from "./page-transition";
import { PageTransitionLayer } from "./page-transition-layer";
import { usePageIssue } from "./use-page-issue";
import { usePagePlace } from "./use-page-place";
import { type PageCue, useStepMotion } from "./use-step-motion";

export type PageLayerProps = { frames: Keyframe[]; cue: PageCue | null };

export function PageLayer({ frames, cue }: PageLayerProps) {
  const t = useTranslations("Pages.issues");
  const page = cue && (frames[cue.step]?.page ?? null);
  const issue = usePageIssue(page);
  const place = useRef<HTMLDivElement>(null);
  const plain = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const pageTransition = useRef<PageTransitionPlayer>(null);

  usePagePlace(place);
  useStepMotion({ frames, cue, plain, picture, pageTransition });

  return (
    <div ref={place} className="[container-type:size] pointer-events-none absolute inset-0">
      <div ref={plain} data-testid="page-cover" className="absolute inset-0 bg-slide" />
      <img ref={picture} alt="" className="absolute inset-0 size-full opacity-0" />
      <PageTransitionLayer ref={pageTransition} />
      {issue && page !== null && (
        <p
          role="alert"
          className="absolute inset-0 grid place-items-center bg-slide px-[10cqw] text-center text-[2cqw] text-balance text-muted-foreground"
        >
          {t(issue, { page })}
        </p>
      )}
    </div>
  );
}
