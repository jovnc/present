import { AuthoringCommand } from "@shared/features/authoring/constants";
import { PanelRight, Pause, Play, Redo2, Undo2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { showKeys } from "@/features/settings/keys";

import type { History } from "./code/code-editor";
import { useCommands } from "./use-commands";

type TopBarProps = {
  history: History;
  isPlaying: boolean;
  isCodeOpen: boolean;
  onCommand: (command: AuthoringCommand) => void;
  children: ReactNode;
};

export function TopBar({ history, isPlaying, isCodeOpen, ...rest }: TopBarProps) {
  const { children, ...actions } = rest;
  const t = useTranslations();
  const command = useCommands();
  return (
    <header className="grid h-11 grid-cols-[1fr_auto_1fr] items-center gap-4 border-b bg-background px-2.5">
      <div className="flex gap-0.5">
        <ToolButton
          label={t("Menu.undo")}
          keys={showKeys("Mod+Z")}
          disabled={!history.canUndo}
          onClick={() => actions.onCommand(AuthoringCommand.Undo)}
        >
          <Undo2 />
        </ToolButton>
        <ToolButton
          label={t("Menu.redo")}
          keys={showKeys("Mod+Shift+Z")}
          disabled={!history.canRedo}
          onClick={() => actions.onCommand(AuthoringCommand.Redo)}
        >
          <Redo2 />
        </ToolButton>
      </div>
      {children}
      <div className="flex items-center justify-end gap-0.5">
        <ToolButton
          {...command("playOrPause")}
          label={t(isPlaying ? "Authoring.pause" : "Authoring.play")}
          variant="default"
          size="sm"
          className="mr-1.5 min-w-20"
        >
          {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current" />}
          {t(isPlaying ? "Authoring.pause" : "Authoring.play")}
        </ToolButton>
        <ToolButton
          {...command("toggleCode")}
          label={t(isCodeOpen ? "Authoring.hideCode" : "Authoring.showCode")}
          aria-pressed={isCodeOpen}
          className="aria-pressed:bg-muted"
        >
          <PanelRight />
        </ToolButton>
      </div>
    </header>
  );
}
