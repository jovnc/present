import { type ComponentProps, useState } from "react";
import { useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";

import { useIcons } from "./hooks/use-icons";
import { IconGrid } from "./icon-grid";

type IconSearchProps = {
  tile: (name: string) => ComponentProps<"button">;
  onEnter?: (name: string) => void;
};

export function IconSearch({ tile, onEnter }: IconSearchProps) {
  const t = useTranslations("Authoring");
  const [query, setQuery] = useState("");
  const icons = useIcons(query);
  const [first] = icons;
  return (
    <div className="flex w-68 flex-col gap-2">
      <SearchField
        label={t("format.searchIcons")}
        value={query}
        onChange={setQuery}
        onEnter={() => {
          if (first && query.trim() !== "") onEnter?.(first);
        }}
      />
      <div className="-m-0.5 h-70 [scrollbar-width:thin] overflow-y-auto p-0.5">
        <IconGrid names={icons} tile={tile} />
        {icons.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            {t("elements.noMatches", { query: query.trim() })}
          </p>
        )}
      </div>
    </div>
  );
}
