import type { Figure } from "@present/figure";
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { useCommands } from "../model/use-commands";
import type { Transport } from "./use-transport";

type TimelineHeaderProps = { figure: Figure; transport: Transport; isOpen: boolean };

export function TimelineHeader({ figure, transport, isOpen }: TimelineHeaderProps) {
  const t = useTranslations("Authoring");
  const command = useCommands();
  const { moment, length, isPlaying, canPlay } = transport;
  const now = Math.min(moment.seconds, length);
  return (
    <div className="flex h-9 shrink-0 items-center gap-0.5 border-b px-2">
      <ToolButton {...command("goToStart")} side="top">
        <SkipBack />
      </ToolButton>
      <ToolButton {...command("playOrPause")} label={t(isPlaying ? "pause" : "play")} side="top">
        {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
      </ToolButton>
      <ToolButton {...command("goToEnd")} side="top">
        <SkipForward />
      </ToolButton>
      <p className="ml-2 text-xs tabular-nums">
        {t("timeline.place", { step: moment.step + 1, count: figure.stepLengths.length })}
        {length > 0 && (
          <span className="ml-2 text-muted-foreground">
            {t("timeline.time", { now: now.toFixed(1), length: length.toFixed(1) })}
          </span>
        )}
      </p>
      {!canPlay && figure.objects.length > 0 && (
        <p className="ml-4 truncate text-xs text-muted-foreground">{t("timeline.noAnimations")}</p>
      )}
      <div className="ml-auto flex gap-0.5">
        {isOpen && (
          <>
            <ToolButton {...command("zoomOut")} side="top">
              <ZoomOut />
            </ToolButton>
            <ToolButton {...command("zoomIn")} side="top">
              <ZoomIn />
            </ToolButton>
          </>
        )}
        <ToolButton
          {...command("toggleTimeline")}
          label={t(isOpen ? "timeline.hide" : "timeline.show")}
          side="top"
          aria-expanded={isOpen}
        >
          {isOpen ? <ChevronDown /> : <ChevronUp />}
        </ToolButton>
      </div>
    </div>
  );
}
