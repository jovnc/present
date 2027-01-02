import { AuthoringCommand } from "@shared/features/authoring/constants";
import { PanelRight, Pause, Play, Presentation, Redo2, Settings, Undo2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { showKeys } from "@/features/commands/keys";
import { useSettings } from "@/features/settings/hooks/use-settings";

import type { History } from "./code/code-editor";
import { useCommands } from "./model/hooks/use-commands";

type TopBarProps = {
  history: History;
  isPlaying: boolean;
  onCommand: (command: AuthoringCommand) => void;
  onOpenSettings: () => void;
};

export function TopBar({ history, isPlaying, onCommand, onOpenSettings }: TopBarProps) {
  const t = useTranslations();
  const command = useCommands();
  const { showPanel } = useSettings();
  return (
    <header className="flex h-11 items-center gap-0.5 border-b bg-background px-2.5">
      <ToolButton
        label={t("Menu.undo")}
        keys={showKeys("Mod+Z")}
        disabled={!history.canUndo}
        onClick={() => onCommand(AuthoringCommand.Undo)}
      >
        <Undo2 />
      </ToolButton>
      <ToolButton
        label={t("Menu.redo")}
        keys={showKeys("Mod+Shift+Z")}
        disabled={!history.canRedo}
        onClick={() => onCommand(AuthoringCommand.Redo)}
      >
        <Redo2 />
      </ToolButton>
      <ToolButton
        {...command("playOrPause")}
        label={t(isPlaying ? "Authoring.pause" : "Authoring.play")}
        variant="default"
        size="sm"
        className="mr-1.5 ml-auto min-w-20 data-disabled:hover:bg-primary"
      >
        {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
        {t(isPlaying ? "Authoring.pause" : "Authoring.play")}
      </ToolButton>
      <ToolButton
        {...command("present")}
        variant="outline"
        size="sm"
        className="mr-1.5 dark:data-disabled:hover:bg-input/30"
      >
        <Presentation />
        {t("Authoring.present")}
      </ToolButton>
      <ToolButton
        {...command("togglePanel")}
        label={t(showPanel ? "Authoring.hidePanel" : "Authoring.showPanel")}
        aria-pressed={showPanel}
        className="aria-pressed:bg-muted"
      >
        <PanelRight />
      </ToolButton>
      <ToolButton label={t("Settings.title")} keys={showKeys("Mod+,")} onClick={onOpenSettings}>
        <Settings />
      </ToolButton>
    </header>
  );
}
