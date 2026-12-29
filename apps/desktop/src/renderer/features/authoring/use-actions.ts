import {
  type Addition,
  addObject,
  dropAt,
  type Figure,
  frameAt,
  joinObjects,
  type NewObject,
  ObjectKind,
  objectsMadeIn,
  planMoves,
  type Point,
} from "@present/figure";
import { useTranslations } from "use-intl";

import { seenIn } from "./canvas/places";
import type { Result } from "./canvas/use-gestures";
import type { SelectionState } from "./use-selection";

type ActionsOptions = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  write: (next: Figure, isRepeat?: boolean) => void;
  onNotice: (text: string) => void;
};

export type Actions = ReturnType<typeof useActions>;

const MOST_JOINED = 12;

export function useActions({ figure, step, selection, write, onNotice }: ActionsOptions) {
  const t = useTranslations("Authoring.notices");
  const { selected, clicked, select } = selection;
  const moment = { step, seconds: Infinity };

  const commit = <Outcome extends { figure: Figure }>(
    outcome: Outcome | null,
    otherwise: string,
  ): Outcome | null => {
    if (outcome) write(outcome.figure);
    else onNotice(otherwise);
    return outcome;
  };

  const finish = ({ figure: next, others = 0, ids }: Result, isRepeat = false) => {
    write(next, isRepeat);
    if (ids)
      select(
        ids.flatMap((id) => next.objects[id] ?? []),
        next,
      );
    if (others > 0) onNotice(t("changedTogether"));
  };

  const selectMade = (addition: Addition | null) => {
    if (!addition) return [];
    const made = objectsMadeIn(addition);
    select(made, addition.figure);
    return made;
  };

  return {
    finish: (result: Result) => finish(result),
    selectAll: () =>
      select(
        seenIn(frameAt(figure, moment)).flatMap(({ object }) =>
          "chart" in object.shape ? [] : object,
        ),
      ),

    nudge: (by: Point, isRepeat: boolean) => {
      const plan = planMoves(figure, selected, moment);
      const drop = plan.ok ? dropAt(plan.moves, by) : null;
      if (plan.ok && drop) finish({ figure: drop.figure, others: plan.others }, isRepeat);
      else onNotice(t(plan.ok ? "changesMore" : plan.reason));
    },

    add: (made: NewObject, at?: Point) => {
      const { kind } = made;
      const isLine = kind === ObjectKind.Line || kind === ObjectKind.Arrow;
      const ends = isLine && !at ? clicked.filter(({ shape }) => !("start" in shape)) : [];
      const canJoin = ends.length > 1 && ends.length <= MOST_JOINED;
      const joined = isLine && canJoin ? joinObjects(figure, kind, ends, step) : null;
      const addition = joined ?? addObject(figure, made, step, at);
      const [object] = selectMade(commit(addition, t("cannotAdd")));
      if (isLine && object && !joined) onNotice(t("dragEnds"));
    },
  };
}
