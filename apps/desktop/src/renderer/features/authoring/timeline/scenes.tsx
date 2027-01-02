import { type Figure, frameAt, pageAt, pageTitle } from "@present/figure";
import { Globe, Play, Plus, X } from "lucide-react";
import { memo, useEffect, useEffectEvent, useRef } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";
import { Slide } from "@/features/slide/slide";
import { cn } from "@/lib/utils";

import type { Scale } from "./scale";

const ON_HOVER =
  "absolute size-5 bg-background/90 opacity-0 shadow-xs group-hover:opacity-100 focus-visible:opacity-100";

const DROP_MARK =
  "before:absolute before:inset-y-0 before:w-0.5 before:rounded-full before:bg-select";

export type Carried = { from: number; to: number };

type ScenesProps = {
  figure: Figure;
  scale: Scale;
  playLengths: readonly number[];
  step: number;
  isPicked: boolean;
  isEnabled: boolean;
  carried: Carried | null;
  onPick: (step: number) => void;
  onPlay: (step: number) => void;
  onAdd: () => void;
  onCarry: (carried: Carried | null) => void;
  onRemove: (step: number) => void;
};

export function Scenes({
  figure,
  scale,
  playLengths,
  step,
  isPicked,
  isEnabled,
  carried,
  ...actions
}: ScenesProps) {
  const t = useTranslations("Authoring.timeline");
  const { onCarry, onPick } = actions;
  const strip = useRef<HTMLOListElement>(null);

  const follow = useEffectEvent((to: number) => {
    const { activeElement, body } = document;
    const isFocused = strip.current?.contains(activeElement);
    // Deleting the focused step leaves the focus on the page's body.
    if (!isFocused && !(isPicked && activeElement === body)) return;
    const thumbnail = strip.current?.querySelector<HTMLElement>(`[data-step="${to}"] button`);
    thumbnail?.focus({ preventScroll: true });
  });
  useEffect(() => follow(step), [step]);

  return (
    <ol ref={strip} data-steps aria-label={t("steps")} className="relative h-15">
      {scale.sections.map(({ step: index, x, width }) => (
        <li
          key={index}
          data-step={index}
          className="pointer-events-none absolute top-1.5"
          style={{ left: x + 2, width: width - 4 }}
        >
          <div
            className={cn(
              "pointer-events-auto sticky left-[calc(--spacing(42)+2px)] flex w-max gap-1",
              index === carried?.from && "opacity-40",
              index === carried?.to && carried.to !== carried.from && DROP_MARK,
              index === carried?.to &&
                (carried.to > carried.from ? "before:-right-2" : "before:left-1"),
            )}
          >
            <span
              className={cn(
                "w-3 text-right text-[10px] leading-4 tabular-nums",
                index === step ? "text-select" : "text-muted-foreground",
              )}
            >
              {index + 1}
            </span>
            <div className="group relative">
              <button
                type="button"
                tabIndex={index === step ? 0 : -1}
                data-chosen={(isPicked && index === step) || undefined}
                aria-current={index === step ? "step" : undefined}
                aria-label={t("stepName", { step: index + 1 })}
                draggable={isEnabled && scale.sections.length > 1}
                onDragStart={({ dataTransfer }) => {
                  dataTransfer.effectAllowed = "move";
                  onCarry({ from: index, to: index });
                }}
                onDragEnd={() => onCarry(null)}
                onFocus={({ target, relatedTarget }) => {
                  const isArriving = !strip.current?.contains(relatedTarget);
                  if (isArriving && target.matches(":focus-visible")) onPick(index);
                }}
                onClick={() => onPick(index)}
                className="block w-20 overflow-hidden rounded-md border bg-slide outline-none focus-visible:ring-2 aria-[current]:border-select aria-[current]:ring-1 aria-[current]:ring-select data-chosen:outline-4 data-chosen:outline-select/30 data-chosen:outline-solid"
              >
                <Thumbnail figure={figure} step={index} />
              </button>
              {Boolean(playLengths[index]) && (
                <ToolButton
                  size="icon-xs"
                  side="top"
                  tabIndex={-1}
                  label={t("playStep")}
                  className={`${ON_HOVER} bottom-1 left-1`}
                  onClick={() => actions.onPlay(index)}
                >
                  <Play className="fill-current" />
                </ToolButton>
              )}
              {scale.sections.length > 1 && isEnabled && (
                <ToolButton
                  size="icon-xs"
                  side="top"
                  tabIndex={-1}
                  label={t("deleteStep", { step: index + 1 })}
                  className={`${ON_HOVER} top-1 right-1`}
                  onClick={() => actions.onRemove(index)}
                >
                  <X />
                </ToolButton>
              )}
            </div>
          </div>
        </li>
      ))}
      <li className="absolute top-1.5" style={{ left: scale.width + 18 }}>
        <Button
          variant="outline"
          tabIndex={-1}
          disabled={!isEnabled}
          onClick={actions.onAdd}
          className="h-11.5 w-20 flex-col gap-0.5 border-dashed text-xs font-normal text-muted-foreground"
        >
          <Plus />
          {t("newStep")}
        </Button>
      </li>
    </ol>
  );
}

const Thumbnail = memo(function Thumbnail({ figure, step }: { figure: Figure; step: number }) {
  const showing = pageAt(figure, step);
  return (
    <span aria-hidden className="relative block">
      {showing && (
        <span className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 px-1 text-[8px] leading-tight text-muted-foreground">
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
