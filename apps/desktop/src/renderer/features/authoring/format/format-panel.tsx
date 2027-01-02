import type { Figure } from "@present/figure";
import { Globe } from "lucide-react";
import { useTranslations } from "use-intl";

import type { Actions } from "../model/hooks/use-actions";
import { type SelectionState, Target } from "../model/hooks/use-selection";
import type { StepActions } from "../model/hooks/use-step-actions";
import { ObjectFormat } from "./object-format";
import { PageFormat } from "./page-format";
import { PanelTitle, SelectionTitle } from "./panel-title";
import { StepFormat } from "./step-format";

type FormatPanelProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  stepActions: (step: number) => StepActions;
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
  stepActions,
  ...data
}: Omit<FormatPanelProps, "isEnabled">) {
  const t = useTranslations("Authoring");
  const { target, selected, page } = selection;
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
  const isStepPicked = target === Target.Step;
  return (
    <>
      <PanelTitle canDelete={isStepPicked}>
        {t("timeline.place", { step: step + 1, count: figure.stepLengths.length })}
      </PanelTitle>
      <StepFormat actions={stepActions(step)} />
      {!isStepPicked && (
        <p className="border-t px-4 py-3 text-xs text-muted-foreground">{t("format.hint")}</p>
      )}
    </>
  );
}
