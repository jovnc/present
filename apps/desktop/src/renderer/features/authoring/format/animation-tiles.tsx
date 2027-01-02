import type { AnimationName, FigureObject } from "@present/figure";

import { useAnimationLabel } from "../model/hooks/use-animation-label";
import { PreviewTile } from "../model/preview-tile";

type AnimationTilesProps = {
  names: readonly AnimationName[];
  objects: readonly FigureObject[];
  current?: AnimationName;
  onPick: (name: AnimationName) => void;
};

export function AnimationTiles({ names, objects, current, onPick }: AnimationTilesProps) {
  const labelOf = useAnimationLabel();
  const kind = objects[0]?.shape.kind;
  return (
    <div className="-mx-1 grid grid-cols-4 gap-1">
      {kind &&
        names.map((name) => (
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
  );
}
