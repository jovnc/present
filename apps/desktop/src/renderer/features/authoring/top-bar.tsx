import { AuthoringCommand } from "@shared/features/authoring/constants";
import { Redo2, Undo2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { showKeys } from "@/features/settings/keys";

import type { History } from "./code/code-editor";

type TopBarProps = { history: History; onCommand: (command: AuthoringCommand) => void };

export function TopBar({ history, onCommand }: TopBarProps) {
  const t = useTranslations("Menu");
  return (
    <header className="flex h-11 items-center gap-0.5 border-b bg-background px-2.5">
      <ToolButton
        label={t("undo")}
        keys={showKeys("Mod+Z")}
        disabled={!history.canUndo}
        onClick={() => onCommand(AuthoringCommand.Undo)}
      >
        <Undo2 />
      </ToolButton>
      <ToolButton
        label={t("redo")}
        keys={showKeys("Mod+Shift+Z")}
        disabled={!history.canRedo}
        onClick={() => onCommand(AuthoringCommand.Redo)}
      >
        <Redo2 />
      </ToolButton>
    </header>
  );
}
