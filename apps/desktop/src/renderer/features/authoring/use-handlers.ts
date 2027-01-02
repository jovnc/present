import {
  type AnimationName,
  animationsFor,
  type Figure,
  type FigureObject,
  ObjectKind,
} from "@present/figure";

import { sharedLook } from "./format/shared-look";
import { ALIGNMENTS } from "./model/alignments";
import type { ElementName } from "./model/appearance";
import { canAlign, canGroup, canSpread } from "./model/selection";
import type { Actions } from "./model/use-actions";
import type { Arming } from "./model/use-arming";
import type { Handlers } from "./model/use-commands";
import { useElements } from "./model/use-elements";

type HandlersOptions = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  actions: Actions;
  onPick: Arming["pick"];
};

export function useHandlers({
  figure,
  step,
  selected,
  actions,
  onPick,
}: HandlersOptions): Handlers {
  const elementNamed = useElements();
  const { change } = actions;

  const add = (name: ElementName) => () => onPick(elementNamed(name));
  const animate = (name: AnimationName) => () => {
    if (animationsFor(figure, selected, step).includes(name)) actions.animate(name);
  };
  const textSizes = () => sharedLook(figure, step, selected).text;
  const resize = (size: number | undefined) => {
    if (size !== undefined) change("size", size);
  };

  return {
    addText: add(ObjectKind.Text),
    addBox: add(ObjectKind.Box),
    addCircle: add(ObjectKind.Circle),
    addDiamond: add(ObjectKind.Diamond),
    addLine: add(ObjectKind.Line),
    addArrow: add(ObjectKind.Arrow),
    addStep: () => actions.addStep(step),
    present: () => window.api.presentFigure(),
    ...(selected.length > 0 && {
      duplicate: actions.duplicate,
      delete: actions.remove,
      copyStyle: actions.copyStyle,
      ...(actions.pasteStyle && { pasteStyle: actions.pasteStyle }),
      bold: () => {
        const { bold } = sharedLook(figure, step, selected);
        if (bold !== null) change("bold", !bold);
      },
      largerText: () => resize(textSizes()?.larger),
      smallerText: () => resize(textSizes()?.smaller),
      bringToFront: actions.bringToFront,
      sendToBack: actions.sendToBack,
      ungroup: actions.ungroup,
      fadeIn: animate("fade_in"),
      fadeOut: animate("fade_out"),
      draw: animate("draw"),
      grow: animate("grow"),
      glide: animate("glide_to"),
      recolour: animate("recolor"),
      pulse: animate("pulse"),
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
