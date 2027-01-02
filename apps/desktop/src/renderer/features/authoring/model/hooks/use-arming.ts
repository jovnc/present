import { type NewObject, ObjectKind } from "@present/figure";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { isDrawn } from "../appearance";
import { canJoin } from "../selection";
import type { Actions } from "./use-actions";
import type { NoticeAction } from "./use-outcomes";
import type { SelectionState } from "./use-selection";

type ArmingOptions = {
  selection: SelectionState;
  onAdd: Actions["add"];
  onNotice: (text: string, action?: NoticeAction) => void;
};

export type Arming = ReturnType<typeof useArming>;

export function useArming({ selection, onAdd, onNotice }: ArmingOptions) {
  const t = useTranslations("Authoring.notices");
  const [armed, setArmed] = useState<NewObject | null>(null);
  const drop = () => setArmed(null);

  const add: Actions["add"] = (made, at) => {
    drop();
    onAdd(made, at);
  };

  const pick = (made: NewObject) => {
    const isLine = made.kind === ObjectKind.Line || made.kind === ObjectKind.Arrow;
    if (made.kind === armed?.kind) drop();
    else if (!isDrawn(made.kind) || (isLine && canJoin(selection.clicked))) add(made);
    else {
      setArmed(made);
      onNotice(t(isLine ? "drawLine" : "drawShape"));
    }
  };

  return { armed, pick, add, drop };
}
