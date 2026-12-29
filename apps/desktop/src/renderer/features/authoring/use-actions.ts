import {
  type Addition,
  addObject,
  type Alignment,
  alignObjects,
  blankFigure,
  changeSetting,
  copyObjects,
  dropAt,
  type Figure,
  type FigureObject,
  frameAt,
  groupObjects,
  joinObjects,
  layerFor,
  linesJoining,
  type NewObject,
  ObjectKind,
  objectsMadeIn,
  pasteObjects,
  planMoves,
  type Point,
  removeObjects,
  type Setting,
  type SettingValue,
  spreadObjects,
  ungroupObjects,
  wholeOf,
} from "@present/figure";
import { useRef } from "react";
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

const SHARED_BY_PARTS: readonly Setting[] = ["layer"];
const MOST_JOINED = 12;

export function useActions({ figure, step, selection, write, onNotice }: ActionsOptions) {
  const t = useTranslations("Authoring.notices");
  const { selected, clicked, select } = selection;
  const moment = { step, seconds: Infinity };
  const copied = useRef({ text: "", own: "" });

  const commit = <Outcome extends { figure: Figure }>(
    outcome: Outcome | null,
    otherwise: string,
  ): Outcome | null => {
    if (outcome) write(outcome.figure);
    else onNotice(otherwise);
    return outcome;
  };

  const keep = (next: Figure | null, otherwise: string) =>
    commit(next && { figure: next }, otherwise) !== null;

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

  const change = (
    name: Setting,
    value: SettingValue,
    picked: readonly FigureObject[] = selected,
  ) => {
    const objects = SHARED_BY_PARTS.includes(name) ? [...new Set(picked.map(wholeOf))] : picked;
    const setup = changeSetting(figure, objects, moment, name, value);
    if (setup) finish(setup);
    else onNotice(t("cannotChange"));
  };

  const removeAll = (objects: readonly FigureObject[]) => {
    if (objects.every(({ shape }) => shape.kind === ObjectKind.Cell)) {
      change("text", "", objects);
      return;
    }
    const lines = linesJoining(figure, objects);
    if (!keep(removeObjects(figure, [...objects, ...lines], moment), t("cannotDelete"))) return;
    select([]);
    if (lines.length > 0) onNotice(t("linesDeleted", { count: lines.length }));
  };

  const paste = (text: string, own = text) => {
    if (text.trim() === "") return;
    const words = { kind: ObjectKind.Text, contents: text.trim() } as const;
    const addition =
      pasteObjects(figure, own, step) ??
      pasteObjects(figure, text, step) ??
      addObject(figure, words, step);
    selectMade(commit(addition, t("cannotAdd")));
  };

  const moveTo = (isFront: boolean) => {
    const layer = layerFor(figure, selected, moment, isFront);
    if (layer !== null) change("layer", layer);
  };

  return {
    remove: () => removeAll(selected),
    paste: (text: string) =>
      paste(text, text === copied.current.text ? copied.current.own : undefined),
    finish: (result: Result) => finish(result),
    copy: () => {
      const text = copyObjects(figure, selected, moment, blankFigure(figure.measure));
      copied.current = { text, own: copyObjects(figure, selected, moment) };
      return text;
    },
    duplicate: () => paste(copyObjects(figure, selected, moment)),
    group: () => keep(groupObjects(figure, selected), t("cannotGroup")),
    ungroup: () => keep(ungroupObjects(figure, selected), t("cannotUngroup")),
    bringToFront: () => moveTo(true),
    sendToBack: () => moveTo(false),
    align: (alignment: Alignment) =>
      keep(alignObjects(figure, selected, moment, alignment), t("cannotArrange")),
    spread: (axis: Alignment["axis"]) =>
      keep(spreadObjects(figure, selected, moment, axis), t("cannotArrange")),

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
