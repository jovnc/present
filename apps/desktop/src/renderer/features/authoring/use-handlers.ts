import { ObjectKind } from "@present/figure";

import type { ElementName } from "./elements/elements";
import { useElements } from "./elements/use-elements";
import type { Actions } from "./use-actions";
import type { Handlers } from "./use-commands";

export function useHandlers(actions: Actions): Handlers {
  const elementNamed = useElements();
  const add = (name: ElementName) => () => actions.add(elementNamed(name));
  return {
    addText: add(ObjectKind.Text),
    addBox: add(ObjectKind.Box),
    addCircle: add(ObjectKind.Circle),
    addDiamond: add(ObjectKind.Diamond),
    addLine: add(ObjectKind.Line),
    addArrow: add(ObjectKind.Arrow),
  };
}
