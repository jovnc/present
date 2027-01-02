import { AuthoringCommand } from "@shared/features/authoring/constants";
import { PanelRight, Presentation, Redo2, Settings, Undo2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { showKeys } from "@/features/commands/keys";
import { useSettings } from "@/features/settings/hooks/use-settings";

import type { History } from "./code/code-editor";
import { useCommands } from "./model/hooks/use-commands";

type TopBarProps = {
  history: History;
  onCommand: (command: AuthoringCommand) => void;
  onOpenSettings: () => void;
};

export function TopBar({ history, onCommand, onOpenSettings }: TopBarProps) {
  const t = useTranslations();
  const command = useCommands();
  const { showPanel } = useSettings();
  return (
    <header className="flex h-11 items-center gap-1 border-b bg-sidebar px-2">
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
        {...command("togglePanel")}
        label={t(showPanel ? "Authoring.hidePanel" : "Authoring.showPanel")}
        aria-pressed={showPanel}
        className="ml-auto aria-pressed:bg-muted"
      >
        <PanelRight />
      </ToolButton>
      <ToolButton label={t("Settings.title")} keys={showKeys("Mod+,")} onClick={onOpenSettings}>
        <Settings />
      </ToolButton>
      <ToolButton
        {...command("present")}
        variant="default"
        size="sm"
        className="ml-2 data-disabled:hover:bg-primary"
      >
        <Presentation />
        {t("Authoring.present")}
      </ToolButton>
    </header>
  );
}
