import type { Figure } from "@present/figure";
import { Globe, MousePointerClick, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { KINDS } from "../model/appearance";
import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import type { PlayActions } from "../model/hooks/use-play-actions";
import { type SelectionState, Target } from "../model/hooks/use-selection";
import type { StepActions } from "../model/hooks/use-step-actions";
import { AnimationFormat } from "./animation-format";
import { ObjectFormat } from "./object-format";
import { PageFormat } from "./page-format";
import { StepFormat } from "./step-format";

type FormatPanelProps = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  playActions: PlayActions;
  stepActions: (step: number) => StepActions;
  onPlayStep: (step: number) => void;
  dataRow: number | null;
  onDataShown: () => void;
};

export function FormatPanel({ figure, step, selection, isEnabled, ...props }: FormatPanelProps) {
  const t = useTranslations("Authoring");
  const { target, selected, play, page } = selection;
  const [first, ...others] = selected;
  if (target === Target.Step) {
    return (
      <div inert={!isEnabled} className="inert:opacity-50">
        <Title>{t("timeline.stepName", { step: step + 1 })}</Title>
        <StepFormat actions={props.stepActions(step)} />
      </div>
    );
  }
  if (page) {
    return (
      <div inert={!isEnabled} className="inert:opacity-50">
        <Title>
          <Globe />
          {t("elements.names.WebPage")}
        </Title>
        <PageFormat showing={page} actions={props.actions.pages} />
      </div>
    );
  }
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
      <Title>
        {others.length === 0 && <Icon />}
        {others.length === 0
          ? t(`elements.names.${first.shape.kind}`)
          : t("format.several", { count: selected.length })}
      </Title>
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

function Title({ children }: { children: ReactNode }) {
  const command = useCommands();
  return (
    <div className="flex items-center justify-between py-1.5 pr-2 pl-4">
      <h2 className="flex items-center gap-2 text-sm font-medium [&_svg]:size-4">{children}</h2>
      <ToolButton {...command("delete")} side="bottom">
        <Trash2 />
      </ToolButton>
    </div>
  );
}
