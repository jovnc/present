import { type Figure, frameAt } from "@present/figure";
import { Play, Plus, X } from "lucide-react";
import { memo } from "react";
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
  isEnabled: boolean;
  carried: Carried | null;
  onShow: (step: number) => void;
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
  isEnabled,
  carried,
  ...actions
}: ScenesProps) {
  const t = useTranslations("Authoring.timeline");
  const { onCarry } = actions;
  return (
    <ol aria-label={t("steps")} className="relative h-15">
      {scale.sections.map(({ step: index, x }) => (
        <li
          key={index}
          data-step={index}
          className={cn(
            "absolute top-1.5 flex gap-1",
            index === carried?.from && "opacity-40",
            index === carried?.to && carried.to !== carried.from && DROP_MARK,
            index === carried?.to &&
              (carried.to > carried.from ? "before:-right-2" : "before:left-1"),
          )}
          style={{ left: x + 2 }}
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
              aria-current={index === step ? "step" : undefined}
              aria-label={t("stepName", { step: index + 1 })}
              draggable={isEnabled && scale.sections.length > 1}
              onDragStart={({ dataTransfer }) => {
                dataTransfer.effectAllowed = "move";
                onCarry({ from: index, to: index });
              }}
              onDragEnd={() => onCarry(null)}
              onClick={() => actions.onShow(index)}
              className="block w-20 overflow-hidden rounded-md border bg-slide outline-none focus-visible:ring-2 focus-visible:ring-ring aria-[current]:border-select aria-[current]:ring-1 aria-[current]:ring-select"
            >
              <Thumbnail figure={figure} step={index} />
            </button>
            {Boolean(playLengths[index]) && (
              <ToolButton
                size="icon-xs"
                side="top"
                label={t("playStep")}
                className={`${ON_HOVER} bottom-1 left-1`}
                onClick={() => actions.onPlay(index)}
              >
                <Play className="fill-current" />
              </ToolButton>
            )}
            {index > 0 && isEnabled && (
              <ToolButton
                size="icon-xs"
                side="top"
                label={t("deleteStep", { step: index + 1 })}
                className={`${ON_HOVER} top-1 right-1`}
                onClick={() => actions.onRemove(index)}
              >
                <X />
              </ToolButton>
            )}
          </div>
        </li>
      ))}
      <li className="absolute top-1.5" style={{ left: scale.width + 18 }}>
        <Button
          variant="outline"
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
  return <Slide aria-hidden frame={frameAt(figure, { step, seconds: Infinity })} />;
});
