import type { Figure } from "@present/figure";
import { useTranslations } from "use-intl";

import type { Actions } from "../model/use-actions";
import type { PlayActions } from "../model/use-play-actions";
import type { SelectionState } from "../model/use-selection";
import { AnimationBar } from "./animation-bar";
import { SelectionBar } from "./selection-bar";

type ToolbarProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  playActions: PlayActions;
  onPlayStep: (step: number) => void;
};

export function Toolbar({ figure, step, selection, isEnabled, ...props }: ToolbarProps) {
  const t = useTranslations("Authoring.toolbar");
  const { actions, playActions, onPlayStep } = props;
  const { selected, play } = selection;
  if (selected.length === 0) return <p className="text-xs text-muted-foreground">{t("hint")}</p>;
  return (
    <fieldset disabled={!isEnabled} className="contents">
      {play ? (
        <AnimationBar
          figure={figure}
          play={play}
          actions={playActions}
          onPlayStep={() => onPlayStep(play.step)}
        />
      ) : (
        <SelectionBar figure={figure} step={step} selected={selected} actions={actions} />
      )}
    </fieldset>
  );
}
