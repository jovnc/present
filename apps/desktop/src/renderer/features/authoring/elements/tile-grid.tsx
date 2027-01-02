import { WEB_PAGE } from "@present/figure";
import { Globe } from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslations } from "use-intl";

import type { TileName } from "../model/appearance";
import { PreviewTile } from "../model/preview-tile";
import { Tile } from "../model/tile";

type TileGridProps = {
  names: readonly TileName[];
  columns: number;
  tile: (name: TileName) => ComponentProps<"button">;
};

export function TileGrid({ names, columns, tile }: TileGridProps) {
  const t = useTranslations("Authoring.elements.names");
  return (
    <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${columns}, 4rem)` }}>
      {names.map((name) =>
        name === WEB_PAGE ? (
          <Tile key={name} label={t(name)} {...tile(name)}>
            <span className="grid aspect-4/3 w-full place-items-center">
              <Globe className="size-6 stroke-[1.4]" />
            </span>
          </Tile>
        ) : (
          <PreviewTile key={name} sample={name} label={t(name)} {...tile(name)} />
        ),
      )}
    </div>
  );
}
