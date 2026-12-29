import type { Figure } from "@present/figure";
import { useTranslations } from "use-intl";

import type { SelectionState } from "../use-selection";
import { SelectionBar } from "./selection-bar";

type ToolbarProps = {
  figure: Figure;
  selection: SelectionState;
  isEnabled: boolean;
};

export function Toolbar({ figure, selection, isEnabled }: ToolbarProps) {
  const t = useTranslations("Authoring.toolbar");
  const { selected } = selection;
  if (selected.length === 0) return <p className="text-xs text-muted-foreground">{t("hint")}</p>;
  return (
    <fieldset disabled={!isEnabled} className="contents">
      <SelectionBar figure={figure} selected={selected} />
    </fieldset>
  );
}
