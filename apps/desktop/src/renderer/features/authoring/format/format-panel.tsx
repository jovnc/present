import type { Figure } from "@present/figure";
import { Globe } from "lucide-react";
import { useTranslations } from "use-intl";

import type { Actions } from "../model/hooks/use-actions";
import type { SelectionState } from "../model/hooks/use-selection";
import { ObjectFormat } from "./object-format";
import { PageFormat } from "./page-format";
import { PanelTitle, SelectionTitle } from "./panel-title";
import { PickHint } from "./pick-hint";

type FormatPanelProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  dataRow: number | null;
  onDataShown: () => void;
};

export function FormatPanel({ isEnabled, ...props }: FormatPanelProps) {
  return (
    <div inert={!isEnabled} className="inert:opacity-50">
      <Contents {...props} />
    </div>
  );
}

function Contents({
  figure,
  step,
  selection,
  actions,
  ...data
}: Omit<FormatPanelProps, "isEnabled">) {
  const t = useTranslations("Authoring");
  const { selected, page } = selection;
  if (page) {
    return (
      <>
        <PanelTitle icon={<Globe />}>{t("elements.names.WebPage")}</PanelTitle>
        <PageFormat showing={page} actions={actions.pages} />
      </>
    );
  }
  if (selected.length > 0) {
    return (
      <>
        <SelectionTitle selected={selected} />
        <ObjectFormat figure={figure} step={step} selected={selected} actions={actions} {...data} />
      </>
    );
  }
  return <PickHint>{t("format.hint")}</PickHint>;
}
