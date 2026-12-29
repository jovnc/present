import { type Figure, type FigureObject, ObjectKind } from "@present/figure";

import type { ElementName } from "./elements/elements";
import { useElements } from "./elements/use-elements";
import { canAlign, canGroup, canSpread } from "./selection";
import { ALIGNMENTS } from "./toolbar/alignments";
import type { Actions } from "./use-actions";
import type { Handlers } from "./use-commands";

type HandlersOptions = {
  figure: Figure;
  selected: readonly FigureObject[];
  actions: Actions;
};

export function useHandlers({ figure, selected, actions }: HandlersOptions): Handlers {
  const elementNamed = useElements();
  const add = (name: ElementName) => () => actions.add(elementNamed(name));

  return {
    addText: add(ObjectKind.Text),
    addBox: add(ObjectKind.Box),
    addCircle: add(ObjectKind.Circle),
    addDiamond: add(ObjectKind.Diamond),
    addLine: add(ObjectKind.Line),
    addArrow: add(ObjectKind.Arrow),
    ...(selected.length > 0 && {
      duplicate: actions.duplicate,
      delete: actions.remove,
      bringToFront: actions.bringToFront,
      sendToBack: actions.sendToBack,
      ungroup: actions.ungroup,
    }),
    ...(canGroup(figure, selected) && { group: actions.group }),
    ...(canAlign(figure, selected) &&
      Object.fromEntries(
        ALIGNMENTS.map((alignment) => [alignment.name, () => actions.align(alignment)]),
      )),
    ...(canSpread(figure, selected) && {
      spreadAcross: () => actions.spread("x"),
      spreadDown: () => actions.spread("y"),
    }),
  };
}
