import {
  type Figure,
  type FigureObject,
  frameAt,
  pageAt,
  pagesIn,
  type Play,
  playNear,
  seenIn,
  type WebPage,
} from "@present/figure";
import { useMemo, useState } from "react";

import { unitOf } from "./selection";

export enum Target {
  Things = "things",
  Step = "step",
  Page = "page",
}

type Selection = {
  target: Target;
  ids: ReadonlySet<number>;
  among: number;
  play: Play | null;
  page?: number;
  isFromCode?: boolean;
};

const NOTHING: Selection = { target: Target.Things, ids: new Set(), among: 0, play: null };

export type SelectionState = ReturnType<typeof useSelection>;

export function useSelection(figure: Figure, step: number) {
  const [selection, setSelection] = useState(NOTHING);
  const { ids, among, play: picked, isFromCode } = selection;
  const play = useMemo(() => picked && playNear(figure, picked), [figure, picked]);
  const selected = useMemo(() => {
    const { objects } = figure;
    if (ids.size === 0 || among !== objects.length) return [];
    const here = new Set(
      seenIn(frameAt(figure, { step, seconds: Infinity })).map(({ object }) => object),
    );
    const isHere = (object: FigureObject) => here.has(object) || playsIn(object, step);
    return objects.filter((object) => ids.has(object.id) && unitOf(figure, object).some(isHere));
  }, [figure, step, ids, among]);

  const clicked = useMemo(
    () => [...ids].flatMap((id) => selected.find((object) => object.id === id) ?? []),
    [ids, selected],
  );

  const select = (objects: readonly FigureObject[], within = figure) =>
    setSelection(choose(objects, within));

  const selectFromCode = (objects: readonly FigureObject[], within: Figure) =>
    setSelection({ ...choose(objects, within), isFromCode: true });

  const pickPlay = (played: Play, within = figure) =>
    setSelection(choose(played.objects, within, played));

  const pickStep = () => setSelection({ ...NOTHING, target: Target.Step });

  const toggle = (unit: readonly FigureObject[]) => {
    const isIn = unit.every((object) => selected.includes(object));
    select(
      isIn
        ? clicked.filter((object) => !unit.includes(object))
        : [...new Set([...clicked, ...unit])],
    );
  };

  const pickPage = (page: WebPage, within = figure) => {
    const pages = pagesIn(within);
    setSelection({
      ...NOTHING,
      target: Target.Page,
      among: pages.length,
      page: pages.indexOf(page),
    });
  };

  const showing = useMemo(() => pageAt(figure, step), [figure, step]);
  const isPagePicked = useMemo(() => {
    const pages = pagesIn(figure);
    return (
      selection.target === Target.Page &&
      among === pages.length &&
      showing?.page === pages[selection.page ?? -1]
    );
  }, [figure, selection, among, showing]);
  if (selection.target === Target.Page && !isPagePicked) setSelection(NOTHING);

  const isPlay = play !== null && selected.length > 0;
  return {
    target: selection.target,
    selected,
    clicked,
    play: isPlay ? play : null,
    showing,
    page: isPagePicked ? showing : null,
    pickedOutsideCode: isFromCode ? null : selection,
    select,
    selectFromCode,
    pickPlay,
    pickStep,
    pickPage,
    toggle,
  };
}

function choose(
  objects: readonly FigureObject[],
  { objects: all }: Figure,
  play: Play | null = null,
): Selection {
  return { ...NOTHING, ids: new Set(objects.map(({ id }) => id)), among: all.length, play };
}

function playsIn({ clips }: FigureObject, step: number): boolean {
  return clips.some((clip) => clip.step === step && clip.change.property !== "hidden");
}
