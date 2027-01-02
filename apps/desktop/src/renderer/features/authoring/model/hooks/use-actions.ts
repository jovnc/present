import {
  type Addition,
  addLine,
  addObject,
  addObjects,
  addStep,
  type Alignment,
  alignObjects,
  animateObjects,
  type AnimationName,
  blankFigure,
  type Changed,
  changeRows,
  changeSetting,
  changeStyle,
  copyObjects,
  type DataRow,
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
  type Moment,
  moverFor,
  moveStep,
  type NewObject,
  ObjectKind,
  objectsMadeIn,
  pasteObjects,
  type Point,
  removeLine,
  removeStep,
  seenIn,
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

import { useSettings } from "@/features/settings/hooks/use-settings";

import { type Pasted, picturesIn } from "../clipboard";
import { areIcons, canJoin, joinable } from "../selection";
import { useChangedWords } from "./use-changed-words";
import { useImageActions } from "./use-image-actions";
import { useLatest } from "./use-latest";
import { type OutcomesOptions, type Result, useOutcomes } from "./use-outcomes";
import { usePageActions } from "./use-page-actions";
import { Target } from "./use-selection";

type ActionsOptions = OutcomesOptions & {
  onShow: (step: number) => void;
  onPlay: (step: number, figure: Figure) => void;
};

type RemovedStep = { before: string; after: string; step: number };
type Copied = { text: string; figure: Figure; objects: readonly FigureObject[]; moment: Moment };

export type Actions = ReturnType<typeof useActions>;

const SHARED_BY_PARTS: readonly Setting[] = ["size", "layer"];

export function useActions({ onShow, onPlay, ...options }: ActionsOptions) {
  const { figure, step, selection, onNotice, onEdit, onMade } = options;
  const t = useTranslations("Authoring.notices");
  const { animationLength } = useSettings();
  const wordsFor = useChangedWords();
  const { selected, clicked, select } = selection;
  const outcomes = useOutcomes(options);
  const { refuse, commit, keep, finish, warnIfEarlier } = outcomes;
  const pages = usePageActions({ ...options, onShow }, outcomes);
  const moment = { step, seconds: Infinity };
  const startOf = (index: number) => figure.stepStarts[index - 1]?.[0];
  const removedSteps = useRef<RemovedStep[]>([]);
  const copied = useRef<Copied | null>(null);
  const [style, setStyle] = useState<Style | null>(null);

  const selectMade = (addition: Addition | null) => {
    if (!addition) return [];
    const made = objectsMadeIn(addition);
    select(made, addition.figure);
    onMade();
    return made;
  };

  const change = (
    name: Setting,
    value: SettingValue,
    picked: readonly FigureObject[] = selected,
  ) => {
    const objects = SHARED_BY_PARTS.includes(name) ? [...new Set(picked.map(wholeOf))] : picked;
    const setup = changeSetting(figure, objects, moment, name, value);
    if (setup) finish({ ...setup, picked: objects });
    else refuse("cannotChange");
  };

  const changeData = (changed: Changed | null) => {
    const made = commit(changed, "cannotChange");
    if (!made) return;
    if (made.figure.objects.length !== figure.objects.length) select([made.object], made.figure);
    if (made.others > 0) onNotice(t("changedTogether"));
    else warnIfEarlier(made.figure);
  };

  const removeAll = (objects: readonly FigureObject[]) => {
    const areCells = objects.every(({ shape }) => shape.kind === ObjectKind.Cell);
    if (areCells) change("text", "", objects);
    else outcomes.remove(objects);
  };

  const copy = () => {
    const another = { figure: blankFigure(figure.measure), step: 0 };
    const text = copyObjects(figure, selected, moment, another);
    copied.current = { text, figure, objects: selected, moment };
    void window.api.markCopied(text);
    return text;
  };

  const ownCodeOf = (text: string) => {
    const from = copied.current;
    if (from?.text !== text) return text;
    return copyObjects(from.figure, from.objects, from.moment, { figure, step });
  };

  const addWords = (text: string, at?: Point) =>
    addObject(figure, { kind: ObjectKind.Text, contents: text.trim() }, step, at);

  const pasteAsText = (text: string, from: Figure) => {
    const addition = addWords(text);
    if (addition) options.write(addition.figure, { from });
    selectMade(addition);
  };

  const paste = (text: string, own = text, at?: Point) => {
    if (text.trim() === "") return;
    const withPage = pages.addPasted(text);
    if (withPage) {
      const onClick = () => pasteAsText(text, withPage);
      onNotice(t("pagePasted"), { label: t("keepAsText"), onClick });
      return;
    }
    const addition = pasteObjects(figure, own, step, { at }) ?? addWords(text, at);
    selectMade(commit(addition, "cannotAdd", startOf(step)));
  };

  const pasteCode = useLatest((text: string, at?: Point) => paste(text, ownCodeOf(text), at));

  const images = useImageActions(options, (made, at) => {
    selectMade(commit(addObjects(figure, made, step, at), "cannotAdd", startOf(step)));
  });

  const arrange = (next: Figure | null) => {
    if (next) finish({ figure: next });
    else refuse("cannotArrange");
  };

  const moveTo = (isFront: boolean) => {
    const layer = layerFor(figure, selected, moment, isFront);
    if (layer !== null) change("layer", layer);
  };

  return {
    change: (name: Setting, value: SettingValue) => change(name, value),
    remove: () => removeAll(selected),
    paste: async (pasted: Pasted, at?: Point) => {
      const { text } = pasted;
      const pictures = picturesIn(pasted);
      if (pictures.length > 0) images.add(pictures, at);
      else
        pasteCode(text.includes(ObjectKind.Image) ? await window.api.bringImages(text) : text, at);
    },
    finish: (result: Result) => finish(result),
    refuse,
    pages,
    images,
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
        else refuse("cannotChange");
      }),
    duplicate: () => paste(copyObjects(figure, selected, moment)),
    group: () => keep(groupObjects(figure, selected), "cannotGroup"),
    ungroup: () => keep(ungroupObjects(figure, selected), "cannotUngroup"),
    bringToFront: () => moveTo(true),
    sendToBack: () => moveTo(false),
    align: (alignment: Alignment) => arrange(alignObjects(figure, selected, moment, alignment)),
    spread: (axis: Alignment["axis"]) => arrange(spreadObjects(figure, selected, moment, axis)),

    selectAll: () =>
      select(
        seenIn(frameAt(figure, moment)).flatMap(({ object }) =>
          "chart" in object.shape ? [] : object,
        ),
      ),

    changeRows: (chart: FigureObject, rows: readonly DataRow[], isRename: boolean) => {
      if (rows.every(({ value }) => Number.isFinite(value))) {
        changeData(changeRows(figure, chart, moment, rows, isRename));
      } else onNotice(t("needsNumber"));
    },

    addLine: (table: FigureObject, kind: LineKind, after: number) =>
      changeData(addLine(figure, table, moment, kind, after)),

    removeLine: (table: FigureObject, kind: LineKind, index: number) =>
      changeData(removeLine(figure, table, moment, kind, index)),

    editText: (object: FigureObject, text: string) => {
      const [name, value] = settingTyped(object, text);
      if (value === undefined) onNotice(t("needsNumber"));
      else if (value === null) removeAll([object]);
      else change(name, value, [object]);
    },

    draft: (object: FigureObject, text: string): Figure | null => {
      const [name, value] = settingTyped(object, text);
      if (value === undefined) return null;
      if (value !== null) {
        const setup = changeSetting(figure, [object], moment, name, value);
        return setup && outcomes.fromHere(setup.figure, [object]);
      }
      return outcomes.without([object]);
    },

    nudge: (by: Point, isRepeat: boolean) => {
      const { plan, refusal } = moverFor(figure, selected, moment);
      const drop = plan.ok ? dropAt(plan.moves, by) : null;
      if (plan.ok && drop) finish({ figure: drop.figure, others: plan.others }, isRepeat);
      else {
        const { reason, together } = refusal(by);
        refuse(reason, undefined, together);
      }
    },

    add: (made: NewObject, at?: Point) => {
      const { kind } = made;
      const isLine = kind === ObjectKind.Line || kind === ObjectKind.Arrow;
      const isJoining = isLine && !at && canJoin(clicked);
      const joined = isJoining ? joinObjects(figure, kind, joinable(clicked), step) : null;
      const addition = joined ?? addObject(figure, made, step, at);
      const [object] = selectMade(commit(addition, "cannotAdd", startOf(step)));
      if (isLine && object && !joined) onNotice(t("dragEnds"));
      if (object && hasTypedWords(object)) onEdit(object);
    },

    animate: (name: AnimationName) => {
      const addition = commit(
        animateObjects(figure, selected, name, step, wordsFor(selected), animationLength),
        "cannotAnimate",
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

    addStep: (after: number) => {
      if (commit(addStep(figure, after), "cannotAddStep", startOf(after))) onShow(after + 1);
    },

    moveStep: (from: number, to: number) => {
      if (!keep(moveStep(figure, from, to), "cannotMoveStep", startOf(from))) return;
      if (selection.target !== Target.Step) select([]);
      onShow(to);
    },

    removeStep: (index: number) => {
      const { length } = figure.stepLengths;
      if (length === 1) {
        onNotice(t("onlyStep"));
        return;
      }
      const removed = removeStep(figure, index);
      if (!keep(removed, "cannotDeleteStep", startOf(index)) || !removed) return;
      removedSteps.current.push({
        before: figure.program.source,
        after: removed.program.source,
        step: index,
      });
      onShow(index < step ? step - 1 : Math.min(step, length - 2));
      onNotice(t("stepDeleted", { step: index + 1 }));
    },

    stepRestored: (from: string, to: string) =>
      removedSteps.current.findLast(({ before, after }) => before === to && after === from)?.step,
  };
}

function settingTyped(object: FigureObject, text: string) {
  if ("value" in object.shape) return ["value", numberIn(text)] as const;
  return ["text", text.trim() === "" && isOnlyWords(object) ? null : text] as const;
}

function numberIn(text: string): number | undefined {
  const number = Number(text);
  return text.trim() !== "" && Number.isFinite(number) ? number : undefined;
}
