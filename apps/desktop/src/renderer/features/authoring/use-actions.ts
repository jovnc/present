import { addObject, type Figure, type NewObject, type Point } from "@present/figure";
import { useTranslations } from "use-intl";

type ActionsOptions = {
  figure: Figure;
  step: number;
  write: (next: Figure) => void;
  onNotice: (text: string) => void;
};

export type Actions = ReturnType<typeof useActions>;

export function useActions({ figure, step, write, onNotice }: ActionsOptions) {
  const t = useTranslations("Authoring.notices");
  return {
    add: (made: NewObject, at?: Point) => {
      const addition = addObject(figure, made, step, at);
      if (addition) write(addition.figure);
      else onNotice(t("cannotAdd"));
    },
  };
}
