import type { Figure } from "@present/figure";
import { MousePointerClick } from "lucide-react";
import { useTranslations } from "use-intl";

import { KINDS } from "../model/appearance";
import type { Actions } from "../model/use-actions";
import type { PlayActions } from "../model/use-play-actions";
import type { SelectionState } from "../model/use-selection";
import { AnimationFormat } from "./animation-format";
import { ObjectFormat } from "./object-format";

type FormatPanelProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  playActions: PlayActions;
  onPlayStep: (step: number) => void;
  dataRow: number | null;
  onDataShown: () => void;
};

export function FormatPanel({ figure, step, selection, isEnabled, ...props }: FormatPanelProps) {
  const t = useTranslations("Authoring");
  const { selected, play } = selection;
  const [first, ...others] = selected;
  if (!first) {
    return (
      <div className="flex flex-col items-center gap-3 px-8 py-12 text-center text-sm text-muted-foreground">
        <MousePointerClick className="size-5" />
        <p>{t("format.hint")}</p>
      </div>
    );
  }
  const { Icon } = KINDS[first.shape.kind];
  return (
    <div inert={!isEnabled} className="inert:opacity-50">
      <h2 className="flex items-center gap-2 px-4 pt-3 pb-1.5 text-sm font-medium [&_svg]:size-4">
        {others.length === 0 && <Icon />}
        {others.length === 0
          ? t(`elements.names.${first.shape.kind}`)
          : t("format.several", { count: selected.length })}
      </h2>
      {play ? (
        <AnimationFormat
          figure={figure}
          play={play}
          actions={props.playActions}
          onPlayStep={() => props.onPlayStep(play.step)}
        />
      ) : (
        <ObjectFormat
          figure={figure}
          step={step}
          selected={selected}
          actions={props.actions}
          dataRow={props.dataRow}
          onDataShown={props.onDataShown}
        />
      )}
    </div>
  );
}
