import type { AnimationName, FigureObject } from "@present/figure";
import { useTranslations } from "use-intl";

import { areIcons } from "./object-kinds";

export function useAnimationLabel() {
  const t = useTranslations("Authoring.animations");
  return (name: AnimationName, objects: readonly FigureObject[]) => {
    return t(name === "change_to" && areIcons(objects) ? "newIcon" : name);
  };
}
