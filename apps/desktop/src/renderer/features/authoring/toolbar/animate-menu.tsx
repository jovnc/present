import { type AnimationName, animationsFor, type Figure, type FigureObject } from "@present/figure";
import { Sparkles } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

import { AnimationTiles } from "./animation-tiles";
import { Picker } from "./picker";

type AnimateMenuProps = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  onPick: (name: AnimationName) => void;
};

export function AnimateMenu({ figure, step, selected, onPick }: AnimateMenuProps) {
  const t = useTranslations("Authoring.toolbar");
  return (
    <Picker
      className="w-96"
      trigger={
        <Button variant="ghost" size="sm">
          <Sparkles />
          {t("animate")}
        </Button>
      }
    >
      {(close) => (
        <AnimationTiles
          names={animationsFor(figure, selected, step)}
          objects={selected}
          onPick={(name) => {
            onPick(name);
            close();
          }}
        />
      )}
    </Picker>
  );
}
