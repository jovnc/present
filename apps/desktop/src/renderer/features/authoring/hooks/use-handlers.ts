import {
  type AnimationName,
  animationsFor,
  type Figure,
  type FlagName,
  ObjectKind,
} from "@present/figure";

import { fromFontSize } from "../format/font-size";
import { sharedLook } from "../format/shared-look";
import { ALIGNMENTS } from "../model/alignments";
import type { ElementName } from "../model/appearance";
import { CONTROLS } from "../model/controls";
import type { Actions } from "../model/hooks/use-actions";
import type { Arming } from "../model/hooks/use-arming";
import type { Handlers } from "../model/hooks/use-commands";
import { useElements } from "../model/hooks/use-elements";
import type { PlayActions } from "../model/hooks/use-play-actions";
import { type SelectionState, Target } from "../model/hooks/use-selection";
import { canAlign, canGroup, canSpread, canStyle } from "../model/selection";

type HandlersOptions = {
  figure: Figure;
  step: number;
  selection: SelectionState;
  isPlaying: boolean;
  actions: Actions;
  playActions: PlayActions;
  onPick: Arming["pick"];
};

export function useHandlers({
  figure,
  step,
  selection,
  isPlaying,
  actions,
  playActions,
  onPick,
}: HandlersOptions): Handlers {
  const elementNamed = useElements();
  const { change } = actions;
  const { target, play, page } = selection;
  const selected = play ? [] : selection.selected;

  const add = (name: ElementName) => () => onPick(elementNamed(name));
  const animate = (name: AnimationName) => () => {
    if (animationsFor(figure, selected, step).includes(name)) actions.animate(name);
  };
  const textSizes = () => sharedLook(figure, step, selected).sizes;
  const resize = (size: number | undefined) => {
    if (size !== undefined) change("size", fromFontSize(size));
  };

  const toggle = (name: FlagName) => {
    const look = sharedLook(figure, step, selected);
    if (look.has(name)) change(name, !look.isOn(name));
  };

  return {
    addText: add(ObjectKind.Text),
    addBox: add(ObjectKind.Box),
    addCircle: add(ObjectKind.Circle),
    addDiamond: add(ObjectKind.Diamond),
    addLine: add(ObjectKind.Line),
    addArrow: add(ObjectKind.Arrow),
    addStep: () => actions.addStep(step),
    present: () => window.api.presentFigure(0),
    presentFromStep: () => window.api.presentFigure(step),
    ...(play && { delete: playActions.remove }),
    ...(target === Target.Step && !isPlaying && { delete: () => actions.removeStep(step) }),
    ...(page && { delete: actions.pages.remove }),
    ...(selected.length > 0 && {
      duplicate: actions.duplicate,
      delete: actions.remove,
      ...Object.fromEntries(
        CONTROLS.flatMap(({ kind, name }) =>
          kind === "button" ? [[name, () => toggle(name)]] : [],
        ),
      ),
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
    ...(canStyle(selected) && {
      copyStyle: actions.copyStyle,
      ...(actions.pasteStyle && { pasteStyle: actions.pasteStyle }),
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
