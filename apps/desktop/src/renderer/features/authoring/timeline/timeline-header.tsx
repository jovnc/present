import type { Figure } from "@present/figure";
import {
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";
import type { Transport } from "@/features/slide/hooks/use-transport";

import { useCommands } from "../model/hooks/use-commands";

type TimelineHeaderProps = {
  figure: Figure;
  transport: Transport;
  isOpen: boolean;
  isEnabled: boolean;
  onAddStep: () => void;
};

export function TimelineHeader({ figure, transport, isOpen, ...props }: TimelineHeaderProps) {
  const t = useTranslations("Authoring");
  const command = useCommands();
  const { moment, length, canPlay, isPlaying } = transport;
  const now = Math.min(moment.seconds, length);
  const playLabel = t(isPlaying ? "pause" : "play");
  return (
    <div className="@container flex h-10 shrink-0 items-center gap-1 border-b px-2">
      <ToolButton {...command("goToStart")} side="top">
        <SkipBack />
      </ToolButton>
      <ToolButton
        {...command("playOrPause")}
        label={playLabel}
        variant="secondary"
        size="sm"
        side="top"
        className="min-w-20 data-disabled:hover:bg-secondary"
      >
        {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
        {playLabel}
      </ToolButton>
      <ToolButton {...command("goToEnd")} side="top">
        <SkipForward />
      </ToolButton>
      <p className="ml-1 shrink-0 text-sm tabular-nums">
        {t("timeline.place", { step: moment.step + 1, count: figure.stepLengths.length })}
      </p>
      {length > 0 && (
        <p className="ml-1 hidden shrink-0 text-sm text-muted-foreground tabular-nums @lg:block">
          {t("timeline.time", { now: now.toFixed(1), length: length.toFixed(1) })}
        </p>
      )}
      {!canPlay && figure.objects.length > 0 && (
        <p className="ml-2 hidden min-w-0 truncate text-xs text-muted-foreground @3xl:block">
          {t("timeline.noAnimations")}
        </p>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <Button variant="outline" size="sm" disabled={!props.isEnabled} onClick={props.onAddStep}>
          <Plus />
          {t("timeline.newStep")}
        </Button>
        {isOpen && (
          <div className="flex">
            <ToolButton {...command("zoomOut")} side="top">
              <ZoomOut />
            </ToolButton>
            <ToolButton {...command("zoomIn")} side="top">
              <ZoomIn />
            </ToolButton>
          </div>
        )}
        <ToolButton
          {...command("toggleTimeline")}
          label={t(isOpen ? "timeline.hide" : "timeline.show")}
          size="sm"
          side="top"
          aria-expanded={isOpen}
        >
          {t("format.timing")}
          {isOpen ? <ChevronDown /> : <ChevronUp />}
        </ToolButton>
      </div>
    </div>
  );
}
