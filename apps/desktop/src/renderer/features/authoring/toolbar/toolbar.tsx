import type { Figure } from "@present/figure";
import { useTranslations } from "use-intl";

import type { Actions } from "../use-actions";
import type { SelectionState } from "../use-selection";
import { SelectionBar } from "./selection-bar";

type ToolbarProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
};

export function Toolbar({ figure, step, selection, isEnabled, actions }: ToolbarProps) {
  const t = useTranslations("Authoring.toolbar");
  const { selected } = selection;
  if (selected.length === 0) return <p className="text-xs text-muted-foreground">{t("hint")}</p>;
  return (
    <fieldset disabled={!isEnabled} className="contents">
      <SelectionBar figure={figure} step={step} selected={selected} actions={actions} />
    </fieldset>
  );
}
