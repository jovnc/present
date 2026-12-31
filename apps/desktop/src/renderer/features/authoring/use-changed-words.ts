import type { FigureObject } from "@present/figure";
import { useTranslations } from "use-intl";

import { ICON_AFTER, ICON_BEFORE } from "./elements/common-icons";
import { areIcons } from "./object-kinds";

export function useChangedWords() {
  const t = useTranslations("Authoring");
  return (objects: readonly FigureObject[]) => {
    if (!areIcons(objects)) return t("changedText");
    return objects.some(({ look }) => look.text === ICON_AFTER) ? ICON_BEFORE : ICON_AFTER;
  };
}
