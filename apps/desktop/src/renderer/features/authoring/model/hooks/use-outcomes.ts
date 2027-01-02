import {
  changesEarlier,
  dropAt,
  type Figure,
  type FigureObject,
  goneFromStep,
  hasTypedWords,
  inEveryStep,
  linesJoining,
  type MoveRefusal,
  onlyFromStep,
  removeObjects,
  type Span,
  type Together,
} from "@present/figure";
import { useRef } from "react";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/hooks/use-settings";

import type { SelectionState } from "./use-selection";

export type Result = {
  figure: Figure;
  base?: Figure;
  others?: number;
  ids?: readonly number[];
  isNew?: boolean;
  picked?: readonly FigureObject[];
};

export type NoticeAction = { label: string; onClick: () => void };

export type Writing = { from?: Figure; isRepeat?: boolean };

export type Refusal =
  | `${MoveRefusal}`
  | "cannotChange"
  | "cannotArrange"
  | "cannotDelete"
  | "cannotGroup"
  | "cannotUngroup"
  | "cannotAdd"
  | "cannotJoin"
  | "cannotAnimate"
  | "cannotAddStep"
  | "cannotDeleteStep"
  | "cannotMoveStep"
  | "cannotRemoveAnimation"
  | "cannotChangeAnimation"
  | "cannotRetime";

export type OutcomesOptions = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  write: (next: Figure, how?: Writing) => void;
  onNotice: (text: string, action?: NoticeAction) => void;
  onEdit: (object: FigureObject) => void;
  onMade: () => void;
  onShowCode: (span: Span) => void;
};

type Edited = { before: Figure; source: string; step: number; picked: readonly FigureObject[] };

export function useOutcomes({ figure, step, selection, write, ...options }: OutcomesOptions) {
  const t = useTranslations("Authoring.notices");
  const { animationLength } = useSettings();
  const { selected, select } = selection;
  const { onNotice, onEdit, onMade, onShowCode } = options;
  const moment = { step, seconds: Infinity };
  const latest = useRef<Edited | null>(null);

  const refuse = (
    reason: Refusal,
    at: Span | undefined = selected[0]?.made.call,
    together: Together | null = null,
  ) => {
    const showCode = at && { label: t("showInCode"), onClick: () => onShowCode(at) };
    const moveTogether = together && {
      label: t("moveTogether"),
      onClick: () => {
        const drop = dropAt(together.moves, together.by);
        if (drop)
          finish({ figure: drop.figure, picked: together.moves.map(({ object }) => object) });
      },
    };
    onNotice(t(reason), moveTogether ?? showCode);
  };

  const commit = <Outcome extends { figure: Figure }>(
    outcome: Outcome | null,
    otherwise: Refusal,
    at?: Span,
  ): Outcome | null => {
    if (outcome) write(outcome.figure);
    else refuse(otherwise, at);
    return outcome;
  };

  const keep = (next: Figure | null, otherwise: Refusal, at?: Span) =>
    commit(next && { figure: next }, otherwise, at) !== null;

  const warnIfEarlier = (next: Figure) => {
    if (changesEarlier(figure, next, step)) onNotice(t("changedEverywhere", { step: step + 1 }));
  };

  const fromHere = (next: Figure, picked: readonly FigureObject[], base = figure) =>
    onlyFromStep(base, next, picked, step, animationLength)?.figure ?? null;

  const finish = (result: Result, isRepeat = false) => {
    const { figure: next, base = figure, others = 0, ids, isNew, picked = selected } = result;
    const only = ids || others > 0 ? null : fromHere(next, picked, base);
    const written = only ?? next;
    const last = latest.current;
    const isSameEdit =
      last?.source === figure.program.source &&
      last.step === step &&
      last.picked.length === picked.length &&
      last.picked.every(({ id }, index) => id === picked[index]?.id);
    const earlier = !only && isSameEdit ? last.before : null;
    const everywhere = only ? next : earlier && inEveryStep(earlier, next, picked, step);
    latest.current = everywhere && {
      before: earlier ?? base,
      source: written.program.source,
      step,
      picked,
    };
    write(written, { isRepeat });
    if (ids) {
      const made = ids.flatMap((id) => next.objects[id] ?? []);
      select(made, next);
      if (next.objects.length > figure.objects.length) onMade();
      if (isNew) made.filter(hasTypedWords).forEach(onEdit);
    }
    if (others > 0) onNotice(t("changedTogether"));
    else if (everywhere) {
      onNotice(
        t(changesEarlier(figure, base, step) ? "colorFromHere" : "onlyFromHere", {
          step: step + 1,
        }),
        {
          label: t("changeEveryStep"),
          onClick: () => write(everywhere, { from: written }),
        },
      );
    } else if (next.objects.length === figure.objects.length) warnIfEarlier(next);
  };

  const without = (objects: readonly FigureObject[]) =>
    removeObjects(figure, [...objects, ...linesJoining(figure, objects)], moment);

  const goneFromHere = (objects: readonly FigureObject[]) =>
    objects.some(({ shape }) => "chart" in shape)
      ? null
      : goneFromStep(figure, objects, step, animationLength);

  const remove = (objects: readonly FigureObject[]) => {
    const gone = goneFromHere(objects);
    const everywhere = without(objects);
    if (gone) {
      write(gone);
      select([]);
      onNotice(
        t("fadesOut", { step: step + 1 }),
        everywhere
          ? { label: t("deleteEverywhere"), onClick: () => write(everywhere, { from: gone }) }
          : undefined,
      );
      return;
    }
    if (!everywhere) {
      refuse("cannotDelete");
      return;
    }
    write(everywhere);
    select([]);
    const lines = linesJoining(figure, objects);
    if (lines.length > 0) onNotice(t("linesDeleted", { count: lines.length }));
    else warnIfEarlier(everywhere);
  };

  return {
    refuse,
    commit,
    keep,
    finish,
    remove,
    warnIfEarlier,
    fromHere: (next: Figure, picked: readonly FigureObject[]) => fromHere(next, picked) ?? next,
    without: (objects: readonly FigureObject[]) => goneFromHere(objects) ?? without(objects),
  };
}
