import { type Figure, type FigureObject, frameAt } from "@present/figure";
import { useMemo, useState } from "react";

import { seenIn } from "./canvas/places";
import { unitOf } from "./selection";

type Selection = { ids: ReadonlySet<number>; among: number };

const NOTHING: Selection = { ids: new Set(), among: 0 };

export type SelectionState = ReturnType<typeof useSelection>;

export function useSelection(figure: Figure, step: number) {
  const [{ ids, among }, setSelection] = useState(NOTHING);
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
    setSelection({ ids: new Set(objects.map(({ id }) => id)), among: within.objects.length });

  const toggle = (unit: readonly FigureObject[]) => {
    const isIn = unit.every((object) => selected.includes(object));
    select(
      isIn
        ? clicked.filter((object) => !unit.includes(object))
        : [...new Set([...clicked, ...unit])],
    );
  };

  return { selected, clicked, select, toggle };
}

function playsIn({ clips }: FigureObject, step: number): boolean {
  return clips.some((clip) => clip.step === step && clip.change.property !== "hidden");
}
