import { type ComponentProps, type Ref, useRef } from "react";
import { useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import type { TileName } from "../model/appearance";
import { IconGrid } from "../model/icon-grid";
import { useMatches } from "./hooks/use-matches";
import { moveFocus } from "./move-focus";
import { TileGrid } from "./tile-grid";

type ElementSearchProps = {
  ref: Ref<HTMLInputElement>;
  query: string;
  isCarrying: boolean;
  onSearch: (query: string) => void;
  tile: (name: TileName) => ComponentProps<"button">;
  iconTile: (name: string) => ComponentProps<"button">;
};

export function ElementSearch({ ref, query, isCarrying, onSearch, ...props }: ElementSearchProps) {
  const t = useTranslations();
  const { names, icons } = useMatches(query);
  const field = useRef<HTMLDivElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const firstTile = () => popup.current?.querySelector<HTMLElement>("button:enabled");
  return (
    <div ref={field} className="ml-2 w-44">
      <SearchField
        ref={ref}
        label={t("Settings.commands.searchElements")}
        value={query}
        onChange={onSearch}
        onEnter={() => firstTile()?.click()}
        onArrowDown={() => firstTile()?.focus()}
        className="h-7"
      />
      <Popover
        open={query.trim() !== ""}
        onOpenChange={(_, { event, reason }) => {
          const isOnField = event.target instanceof Node && field.current?.contains(event.target);
          if (isCarrying || (isOnField && reason === "outside-press")) return;
          if (reason === "escape-key") field.current?.querySelector("input")?.focus();
          onSearch("");
        }}
      >
        <PopoverContent
          ref={popup}
          anchor={field}
          align="start"
          sideOffset={12}
          aria-label={t("Settings.commands.searchElements")}
          initialFocus={false}
          finalFocus={false}
          onKeyDown={moveFocus}
          className={cn(
            "max-h-96 w-72 [scrollbar-width:thin] overflow-y-auto",
            isCarrying && "pointer-events-none opacity-0",
          )}
        >
          {names.length > 0 && <TileGrid names={names} columns={4} tile={props.tile} />}
          {icons.length > 0 && (
            <section className="mt-3 first:mt-0">
              <h2 className="px-1 pb-1 text-xs font-medium text-muted-foreground">
                {t("Authoring.elements.sections.icons")}
              </h2>
              <IconGrid names={icons} tile={props.iconTile} />
            </section>
          )}
          {names.length + icons.length === 0 && (
            <p className="px-1 py-6 text-center text-sm text-muted-foreground">
              {t("Authoring.elements.noMatches", { query: query.trim() })}
            </p>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
