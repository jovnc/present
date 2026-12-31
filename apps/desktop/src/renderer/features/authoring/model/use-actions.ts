import {
  type Addition,
  addLine,
  addObject,
  addStep,
  type Alignment,
  alignObjects,
  animateObjects,
  type AnimationName,
  blankFigure,
  type Changed,
  changeLabels,
  changeSetting,
  changeStyle,
  changeValues,
  copyObjects,
  dropAt,
  type Figure,
  type FigureObject,
  frameAt,
  groupObjects,
  hasTypedWords,
  isOnlyWords,
  joinObjects,
  layerFor,
  type LineKind,
  linesJoining,
  moveStep,
  type NewObject,
  ObjectKind,
  objectsMadeIn,
  onlyFromStep,
  pasteObjects,
  planMoves,
  playsOf,
  type Point,
  removeLine,
  removeObjects,
  removeStep,
  type Setting,
  type SettingValue,
  spreadObjects,
  stepsPlaying,
  type Style,
  styleOf,
  ungroupObjects,
  wholeOf,
} from "@present/figure";
import { useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/use-settings";

import { areIcons, canJoin, joinable, seenIn } from "./selection";
import { useChangedWords } from "./use-changed-words";
import type { SelectionState } from "./use-selection";

export type Result = { figure: Figure; others?: number; ids?: readonly number[] };

export type NoticeAction = { label: string; onClick: () => void };

export type Writing = { from?: Figure; isRepeat?: boolean };

type ActionsOptions = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  write: (next: Figure, how?: Writing) => void;
  onNotice: (text: string, action?: NoticeAction) => void;
  onEdit: (object: FigureObject) => void;
  onShow: (step: number) => void;
  onPlay: (step: number, figure: Figure) => void;
};

export type Actions = ReturnType<typeof useActions>;

const SHARED_BY_PARTS: readonly Setting[] = ["size", "layer"];

type Edited = { before: Figure; source: string; step: number; picked: readonly FigureObject[] };

export function useActions({ figure, step, selection, write, ...options }: ActionsOptions) {
  const t = useTranslations("Authoring.notices");
  const { animationLength } = useSettings();
  const wordsFor = useChangedWords();
  const { selected, clicked, select } = selection;
  const { onNotice, onEdit, onShow, onPlay } = options;
  const moment = { step, seconds: Infinity };
  const latest = useRef<Edited | null>(null);
  const copied = useRef({ text: "", own: "" });
  const [style, setStyle] = useState<Style | null>(null);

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
    write(next, { isRepeat });
    if (ids)
      select(
        ids.flatMap((id) => next.objects[id] ?? []),
        next,
      );
    if (others > 0) onNotice(t("changedTogether"));
    else if (!ids) offerFromHere(next);
  };

  const offerFromHere = (next: Figure) => {
    const { source } = figure.program;
    const last = latest.current;
    const isSame =
      last?.source === source &&
      last.step === step &&
      last.picked.length === selected.length &&
      last.picked.every(({ id }, index) => id === selected[index]?.id);
    const before = isSame ? last.before : figure;
    latest.current = { before, source: next.program.source, step, picked: selected };
    const onlyFrom = (start: Figure) => onlyFromStep(start, next, selected, step, animationLength);
    const only = onlyFrom(before) ?? onlyFrom(figure);
    if (!only) return;
    onNotice(t("changedEarlier"), {
      label: t("onlyFromHere", { step: step + 1 }),
      onClick: () => write(only.figure, { from: next }),
    });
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

  const changeData = (changed: Changed | null) => {
    const made = commit(changed, t("cannotChange"));
    if (!made) return;
    select([made.object], made.figure);
    if (made.others > 0) onNotice(t("changedTogether"));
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

  const copy = () => {
    const text = copyObjects(figure, selected, moment, blankFigure(figure.measure));
    copied.current = { text, own: copyObjects(figure, selected, moment) };
    return text;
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
    change: (name: Setting, value: SettingValue) => change(name, value),
    remove: () => removeAll(selected),
    paste: (text: string) =>
      paste(text, text === copied.current.text ? copied.current.own : undefined),
    finish: (result: Result) => finish(result),
    copy,
    cut: () => {
      const text = copy();
      removeAll(selected);
      return text;
    },
    copyStyle: () => {
      const [first] = selected;
      if (first) setStyle(styleOf(frameAt(figure, moment), first, figure.measure));
    },
    pasteStyle:
      style &&
      (() => {
        const setup = changeStyle(figure, selected, moment, style);
        if (setup) finish(setup);
        else onNotice(t("cannotChange"));
      }),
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

    changeValues: (text: string) => {
      const [chart] = selected;
      const values = numbersIn(text);
      if (!chart || !values) onNotice(t("needsNumbers"));
      else changeData(changeValues(figure, chart, moment, values));
    },

    changeLabels: (text: string) => {
      const [chart] = selected;
      const labels = text.split(",").map((label) => label.trim());
      if (chart) changeData(changeLabels(figure, chart, labels));
    },

    addLine: (table: FigureObject, kind: LineKind, after: number) =>
      changeData(addLine(figure, table, moment, kind, after)),

    removeLine: (table: FigureObject, kind: LineKind, index: number) =>
      changeData(removeLine(figure, table, moment, kind, index)),

    editText: (object: FigureObject, text: string) => {
      const [name, value] = settingTyped(object, text);
      if (value === undefined) onNotice(t("needsNumbers"));
      else if (value === null) removeAll([object]);
      else change(name, value, [object]);
    },

    draft: (object: FigureObject, text: string): Figure | null => {
      const [name, value] = settingTyped(object, text);
      if (value === undefined) return null;
      if (value !== null) {
        return changeSetting(figure, [object], moment, name, value)?.figure ?? null;
      }
      return removeObjects(figure, [object, ...linesJoining(figure, [object])], moment);
    },

    nudge: (by: Point, isRepeat: boolean) => {
      const plan = planMoves(figure, selected, moment);
      const drop = plan.ok ? dropAt(plan.moves, by) : null;
      if (plan.ok && drop) finish({ figure: drop.figure, others: plan.others }, isRepeat);
      else onNotice(t(plan.ok ? "changesMore" : plan.reason));
    },

    add: (made: NewObject, at?: Point) => {
      const { kind } = made;
      const isLine = kind === ObjectKind.Line || kind === ObjectKind.Arrow;
      const isJoining = isLine && !at && canJoin(clicked);
      const joined = isJoining ? joinObjects(figure, kind, joinable(clicked), step) : null;
      const addition = joined ?? addObject(figure, made, step, at);
      const [object] = selectMade(commit(addition, t("cannotAdd")));
      if (isLine && object && !joined) onNotice(t("dragEnds"));
      if (object && hasTypedWords(object)) onEdit(object);
    },

    animate: (name: AnimationName) => {
      const addition = commit(
        animateObjects(figure, selected, name, step, wordsFor(selected), animationLength),
        t("cannotAnimate"),
      );
      if (!addition) return;
      const steps = stepsPlaying(addition).size;
      if (steps > 1) onNotice(t("playsInSteps", { count: steps }));
      else if (name === "glide_to") onNotice(t("dragToEnd"));
      else if (name === "change_to" && areIcons(selected)) onNotice(t("pickNewIcon"));
      const [only, ...others] = selected;
      const isReworded = name === "change_to" && only && others.length === 0 && hasTypedWords(only);
      if (isReworded) onEdit(only);
      else onPlay(step, addition.figure);
    },

    addStep: () => {
      if (commit(addStep(figure, step), t("cannotAddStep"))) onShow(step + 1);
    },

    moveStep: (from: number, to: number) => {
      if (!keep(moveStep(figure, from, to), t("cannotMoveStep"))) return;
      select([]);
      onShow(to);
    },

    removeStep: (index: number) => {
      const isPlayed = playsOf(figure).some((play) => play.step === index);
      if (!keep(removeStep(figure, index), t("cannotDeleteStep"))) return;
      if (index <= step) onShow(step - 1);
      if (isPlayed) onNotice(t("stepDeleted", { step: index + 1 }));
    },
  };
}

function settingTyped(object: FigureObject, text: string) {
  if ("value" in object.shape) return ["value", numbersIn(text)?.[0]] as const;
  return ["text", text.trim() === "" && isOnlyWords(object) ? null : text] as const;
}

function numbersIn(text: string): number[] | null {
  const numbers = text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  return numbers.length > 0 && numbers.every(Number.isFinite) ? numbers : null;
}
