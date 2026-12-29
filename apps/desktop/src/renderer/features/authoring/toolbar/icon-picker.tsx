import { Shapes } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";

import { IconGrid } from "../elements/icon-grid";
import { useIcons } from "../elements/use-icons";
import { Picker } from "./picker";

type IconPickerProps = { onPick: (name: string) => void };

export function IconPicker({ onPick }: IconPickerProps) {
  const t = useTranslations("Authoring.toolbar");
  return (
    <Picker
      className="flex w-72 flex-col gap-2"
      trigger={
        <Button variant="ghost" size="sm">
          <Shapes />
          {t("changeIcon")}
        </Button>
      }
    >
      {(close) => (
        <IconSearch
          onPick={(name) => {
            onPick(name);
            close();
          }}
        />
      )}
    </Picker>
  );
}

function IconSearch({ onPick }: IconPickerProps) {
  const t = useTranslations("Authoring");
  const [query, setQuery] = useState("");
  const icons = useIcons(query);
  return (
    <>
      <SearchField label={t("toolbar.searchIcons")} value={query} onChange={setQuery} />
      <IconGrid
        names={icons}
        tile={(name) => ({ onClick: () => onPick(name) })}
        className="max-h-64 [scrollbar-width:thin] overflow-y-auto"
      />
      {icons.length === 0 && (
        <p className="py-4 text-center text-sm text-muted-foreground">
          {t("elements.noMatches", { query: query.trim() })}
        </p>
      )}
    </>
  );
}
