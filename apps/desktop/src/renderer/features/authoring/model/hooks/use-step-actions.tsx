import { ArrowLeftToLine, ArrowRightToLine, Play, Plus, Presentation, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import type { Transport } from "@/features/slide/hooks/use-transport";

import type { Actions } from "./use-actions";

type StepAction = { icon: ReactNode; label: string; disabled?: boolean; onClick: () => void };

export type StepActions = readonly (readonly StepAction[])[];

export function useStepActions(
  { playLengths: lengths, isPlaying, playStep }: Transport,
  { addStep, moveStep, removeStep }: Actions,
) {
  const t = useTranslations("Authoring.timeline");
  return (step: number): StepActions => [
    [
      {
        icon: <Play />,
        label: t("playStep"),
        disabled: !lengths[step],
        onClick: () => playStep(step),
      },
      {
        icon: <Presentation />,
        label: t("presentFromStep"),
        onClick: () => void window.api.presentFigure(step),
      },
      { icon: <Plus />, label: t("newStepAfter"), onClick: () => addStep(step) },
    ],
    [
      {
        icon: <ArrowLeftToLine />,
        label: t("moveStepEarlier"),
        disabled: step === 0,
        onClick: () => moveStep(step, step - 1),
      },
      {
        icon: <ArrowRightToLine />,
        label: t("moveStepLater"),
        disabled: step === lengths.length - 1,
        onClick: () => moveStep(step, step + 1),
      },
    ],
    [
      {
        icon: <Trash2 />,
        label: t("deleteStep", { step: step + 1 }),
        disabled: isPlaying || lengths.length === 1,
        onClick: () => removeStep(step),
      },
    ],
  ];
}
