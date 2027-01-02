import type { Figure } from "@present/figure";
import { Play, Plus, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";
import { Button } from "@/components/ui/button";
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu";
import type { Transport } from "@/features/slide/hooks/use-transport";
import { cn } from "@/lib/utils";

import type { Actions } from "../model/hooks/use-actions";
import { type SelectionState, Target } from "../model/hooks/use-selection";
import type { StepActions } from "../model/hooks/use-step-actions";
import { StepMenu } from "./step-menu";
import { Thumbnail } from "./thumbnail";

type StepListProps = {
  figure: Figure;
  transport: Transport;
  selection: SelectionState;
  isEnabled: boolean;
  actions: Actions;
  stepActions: (step: number) => StepActions;
};

const ON_HOVER =
  "absolute size-5 bg-background/90 opacity-0 shadow-xs group-hover:opacity-100 focus-visible:opacity-100";

const DROP_MARK =
  "before:absolute before:right-3 before:left-8 before:h-0.5 before:rounded-full before:bg-select";

export function StepList({ figure, transport, selection, isEnabled, ...props }: StepListProps) {
  const t = useTranslations("Authoring.timeline");
  const { actions, stepActions } = props;
  const { playLengths } = transport;
  const { step } = transport.moment;
  const count = figure.stepLengths.length;
  const isPicked = selection.target === Target.Step;
  const list = useRef<HTMLOListElement>(null);
  const [carried, setCarried] = useState<{ from: number; to: number } | null>(null);
  const [stepAsked, setStepAsked] = useState(0);

  const pick = (to: number) => {
    transport.rest(to);
    selection.pickStep();
  };

  const follow = useEffectEvent((to: number) => {
    const item = list.current?.querySelector(`[data-step="${to}"]`);
    item?.scrollIntoView({ block: "nearest" });
    const { activeElement, body } = document;
    const isFocused = list.current?.contains(activeElement);
    // Deleting the focused step leaves the focus on the page's body.
    if (!isFocused && !(isPicked && activeElement === body)) return;
    item?.querySelector("button")?.focus({ preventScroll: true });
  });
  useEffect(() => follow(step), [step]);

  return (
    <div className="row-span-2 flex min-h-0 w-[min(12.5vw,10.5rem)] flex-col border-r bg-sidebar">
      <h2 className="px-3 pt-3 pb-1 text-xs font-medium text-muted-foreground">{t("steps")}</h2>
      <ContextMenu>
        <ContextMenuTrigger
          className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto"
          onPointerDown={({ button, target, currentTarget }) => {
            const isOutside = target !== currentTarget && stepUnder(target) === undefined;
            if (button === 0 && isOutside) selection.select([]);
          }}
          onContextMenu={(event) => {
            const asked = stepUnder(event.target);
            if (isEnabled && asked !== undefined) setStepAsked(asked);
            else event.preventBaseUIHandler();
          }}
          onDragOver={(event) => {
            if (!carried) return;
            event.preventDefault();
            const to = stepUnder(event.target) ?? count - 1;
            if (to !== carried.to) setCarried({ ...carried, to });
          }}
          onDrop={() => {
            if (carried && carried.to !== carried.from) actions.moveStep(carried.from, carried.to);
          }}
        >
          <ol ref={list} data-steps aria-label={t("steps")} className="min-h-full py-px">
            {figure.stepLengths.map((_, index) => (
              <li
                key={index}
                data-step={index}
                className={cn(
                  "relative flex gap-1.5 py-1.5 pr-3 pl-2",
                  index === carried?.from && "opacity-40",
                  index === carried?.to && carried.to !== carried.from && DROP_MARK,
                  index === carried?.to &&
                    (carried.to > carried.from ? "before:-bottom-px" : "before:-top-px"),
                )}
              >
                <span
                  className={cn(
                    "w-4.5 shrink-0 text-right text-xs tabular-nums",
                    index === step ? "font-medium" : "text-muted-foreground",
                  )}
                >
                  {index + 1}
                </span>
                <div className="group relative min-w-0 flex-1">
                  <button
                    type="button"
                    tabIndex={index === step ? 0 : -1}
                    data-chosen={(isPicked && index === step) || undefined}
                    aria-current={index === step ? "step" : undefined}
                    aria-label={t("stepName", { step: index + 1 })}
                    draggable={isEnabled && count > 1}
                    onDragStart={({ dataTransfer }) => {
                      dataTransfer.effectAllowed = "move";
                      setCarried({ from: index, to: index });
                    }}
                    onDragEnd={() => setCarried(null)}
                    onFocus={({ target, relatedTarget }) => {
                      const isArriving = !list.current?.contains(relatedTarget);
                      if (isArriving && target.matches(":focus-visible")) pick(index);
                    }}
                    onClick={() => pick(index)}
                    className="block w-full overflow-hidden rounded-md border bg-slide outline-none focus-visible:ring-2 aria-[current]:border-select aria-[current]:ring-1 aria-[current]:ring-select data-chosen:outline-4 data-chosen:outline-select/30 data-chosen:outline-solid"
                  >
                    <Thumbnail figure={figure} step={index} />
                  </button>
                  {Boolean(playLengths[index]) && (
                    <ToolButton
                      size="icon-xs"
                      side="right"
                      tabIndex={-1}
                      label={t("playStep")}
                      className={`${ON_HOVER} bottom-1 left-1`}
                      onClick={() => transport.playStep(index)}
                    >
                      <Play className="fill-current" />
                    </ToolButton>
                  )}
                  {count > 1 && isEnabled && (
                    <ToolButton
                      size="icon-xs"
                      side="right"
                      tabIndex={-1}
                      label={t("deleteStep", { step: index + 1 })}
                      className={`${ON_HOVER} top-1 right-1`}
                      onClick={() => actions.removeStep(index)}
                    >
                      <X />
                    </ToolButton>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </ContextMenuTrigger>
        <StepMenu actions={stepActions(stepAsked)} />
      </ContextMenu>
      <div className="flex h-10.25 shrink-0 items-center border-t px-2">
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          disabled={!isEnabled}
          onClick={() => actions.addStep(count - 1)}
        >
          <Plus />
          {t("newStep")}
        </Button>
      </div>
    </div>
  );
}

function stepUnder(target: EventTarget): number | undefined {
  const item = target instanceof Element ? target.closest<HTMLElement>("[data-step]") : null;
  return item ? Number(item.dataset.step) : undefined;
}
