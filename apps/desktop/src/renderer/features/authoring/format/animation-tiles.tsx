import type { AnimationName, FigureObject } from "@present/figure";
import { useTranslations } from "use-intl";

import { Effect, EFFECT_COLORS, EFFECTS } from "../model/appearance";
import { useAnimationLabel } from "../model/hooks/use-animation-label";
import { PreviewTile } from "../model/preview-tile";
import { SectionHeading } from "./section";

type AnimationTilesProps = {
  names: readonly AnimationName[];
  objects: readonly FigureObject[];
  current?: AnimationName;
  onPick: (name: AnimationName) => void;
};

export function AnimationTiles({ names, objects, current, onPick }: AnimationTilesProps) {
  const t = useTranslations("Authoring");
  const labelOf = useAnimationLabel();
  const kind = objects[0]?.shape.kind;
  const groups = Object.values(Effect)
    .map((effect) => ({ effect, names: names.filter((name) => EFFECTS[name] === effect) }))
    .filter((group) => group.names.length > 0);
  return (
    <section
      aria-label={t("format.animate")}
      className="flex flex-col gap-3 px-4 pt-1 pb-4 not-first-of-type:border-t not-first-of-type:pt-3"
    >
      {kind &&
        groups.map((group) => (
          <div key={group.effect}>
            <SectionHeading>
              <span
                className="size-2 rounded-full"
                style={{ background: EFFECT_COLORS[group.effect] }}
              />
              {t(`animate.effects.${group.effect}`)}
            </SectionHeading>
            <div className="-mx-1 grid grid-cols-[repeat(auto-fill,minmax(4.5rem,1fr))] gap-1">
              {group.names.map((name) => (
                <PreviewTile
                  key={name}
                  sample={kind}
                  animation={name}
                  label={labelOf(name, objects)}
                  aria-pressed={current && name === current}
                  onClick={() => onPick(name)}
                />
              ))}
            </div>
          </div>
        ))}
    </section>
  );
}
