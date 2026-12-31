import { ArrowLeftToLine, ArrowRightToLine, Play, Trash2 } from "lucide-react";
import { useTranslations } from "use-intl";

import { MenuItem } from "@/components/menu-item";
import { ContextMenuContent, ContextMenuSeparator } from "@/components/ui/context-menu";

type StepMenuProps = {
  step: number;
  lengths: readonly number[];
  onPlay: (step: number) => void;
  onMove: (from: number, to: number) => void;
  onRemove: (step: number) => void;
};

export function StepMenu({ step, lengths, onPlay, onMove, onRemove }: StepMenuProps) {
  const t = useTranslations("Authoring.timeline");
  return (
    <ContextMenuContent>
      <MenuItem
        icon={<Play />}
        label={t("playStep")}
        disabled={!lengths[step]}
        onClick={() => onPlay(step)}
      />
      <ContextMenuSeparator />
      <MenuItem
        icon={<ArrowLeftToLine />}
        label={t("moveStepEarlier")}
        disabled={step === 0}
        onClick={() => onMove(step, step - 1)}
      />
      <MenuItem
        icon={<ArrowRightToLine />}
        label={t("moveStepLater")}
        disabled={step === lengths.length - 1}
        onClick={() => onMove(step, step + 1)}
      />
      <ContextMenuSeparator />
      <MenuItem
        icon={<Trash2 />}
        label={t("deleteStep", { step: step + 1 })}
        disabled={step === 0}
        onClick={() => onRemove(step)}
      />
    </ContextMenuContent>
  );
}
