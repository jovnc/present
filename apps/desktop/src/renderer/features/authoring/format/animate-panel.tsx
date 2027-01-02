import { animationsFor, type Figure, type FigureObject } from "@present/figure";
import { MousePointerClick } from "lucide-react";
import { useMemo } from "react";
import { useTranslations } from "use-intl";

import type { Actions } from "../model/hooks/use-actions";
import type { PlayActions } from "../model/hooks/use-play-actions";
import type { SelectionState } from "../model/hooks/use-selection";
import { AnimationFormat } from "./animation-format";
import { AnimationTiles } from "./animation-tiles";
import { SelectionTitle } from "./panel-title";

type AnimatePanelProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  playActions: PlayActions;
  onPlayStep: (step: number) => void;
};

export function AnimatePanel({ figure, step, selection, isEnabled, ...props }: AnimatePanelProps) {
  const t = useTranslations("Authoring.animate");
  const { selected, play, page } = selection;
  if (selected.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-8 py-12 text-center text-sm text-muted-foreground">
        <MousePointerClick className="size-5" />
        <p className="text-balance">{t(page ? "pageHint" : "hint")}</p>
      </div>
    );
  }
  return (
    <div inert={!isEnabled} className="inert:opacity-50">
      <SelectionTitle selected={selected} play={play} />
      {play ? (
        <AnimationFormat
          figure={figure}
          play={play}
          actions={props.playActions}
          onPlayStep={() => props.onPlayStep(play.step)}
        />
      ) : (
        <NewAnimation
          figure={figure}
          step={step}
          selected={selected}
          onPick={props.actions.animate}
        />
      )}
    </div>
  );
}

type NewAnimationProps = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  onPick: Actions["animate"];
};

function NewAnimation({ figure, step, selected, onPick }: NewAnimationProps) {
  const names = useMemo(() => animationsFor(figure, selected, step), [figure, step, selected]);
  return <AnimationTiles names={names} objects={selected} onPick={onPick} />;
}
