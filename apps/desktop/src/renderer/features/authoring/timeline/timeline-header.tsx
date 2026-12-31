import type { Figure } from "@present/figure";
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { showKeys } from "@/features/settings/keys";

import { useCommands } from "../use-commands";
import type { Transport } from "./use-transport";

type TimelineHeaderProps = { figure: Figure; transport: Transport };

export function TimelineHeader({ figure, transport }: TimelineHeaderProps) {
  const t = useTranslations("Authoring");
  const command = useCommands();
  const { moment, length, isPlaying, turn } = transport;
  const now = Math.min(moment.seconds, length);
  const count = figure.stepLengths.length;
  return (
    <div className="flex h-9 shrink-0 items-center gap-0.5 border-t px-2">
      <ToolButton {...command("goToStart")} side="top">
        <SkipBack />
      </ToolButton>
      <ToolButton {...command("playOrPause")} label={t(isPlaying ? "pause" : "play")} side="top">
        {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
      </ToolButton>
      <ToolButton {...command("goToEnd")} side="top">
        <SkipForward />
      </ToolButton>
      <span className="mx-1.5 h-5 w-px bg-border" />
      <ToolButton
        label={t("timeline.previousStep")}
        keys={showKeys("ArrowLeft")}
        side="top"
        disabled={moment.step === 0}
        onClick={() => turn(-1)}
      >
        <ChevronLeft />
      </ToolButton>
      <p className="px-1 text-xs tabular-nums">
        {t("timeline.place", { step: moment.step + 1, count })}
      </p>
      <ToolButton
        label={t("timeline.nextStep")}
        keys={showKeys("ArrowRight")}
        side="top"
        disabled={moment.step === count - 1}
        onClick={() => turn(1)}
      >
        <ChevronRight />
      </ToolButton>
      {length > 0 && (
        <p className="ml-2 text-xs text-muted-foreground tabular-nums">
          {t("timeline.time", { now: now.toFixed(1), length: length.toFixed(1) })}
        </p>
      )}
    </div>
  );
}
