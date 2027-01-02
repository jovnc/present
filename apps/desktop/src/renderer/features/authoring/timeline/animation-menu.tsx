import type { Play } from "@present/figure";
import { ArrowLeftToLine, ArrowRightToLine, Play as PlayIcon, Trash2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { MenuItem } from "@/components/menu-item";
import { ContextMenuContent, ContextMenuSeparator } from "@/components/ui/context-menu";

import { useCommands } from "../model/hooks/use-commands";

type AnimationMenuProps = {
  play: Play;
  steps: number;
  onPlayStep: () => void;
  onMoveTo: (step: number) => void;
};

export function AnimationMenu({ play: { step }, steps, onPlayStep, onMoveTo }: AnimationMenuProps) {
  const t = useTranslations("Authoring.timeline");
  const command = useCommands();
  return (
    <ContextMenuContent>
      <MenuItem icon={<PlayIcon />} label={t("playStep")} onClick={onPlayStep} />
      <ContextMenuSeparator />
      <MenuItem
        icon={<ArrowLeftToLine />}
        label={t("toPrevious")}
        disabled={step === 0}
        onClick={() => onMoveTo(step - 1)}
      />
      <MenuItem
        icon={<ArrowRightToLine />}
        label={t("toNext")}
        disabled={step === steps - 1}
        onClick={() => onMoveTo(step + 1)}
      />
      <ContextMenuSeparator />
      <MenuItem icon={<Trash2 />} {...command("delete")} />
    </ContextMenuContent>
  );
}
