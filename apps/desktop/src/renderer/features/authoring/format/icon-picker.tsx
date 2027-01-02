import { Shapes } from "lucide-react";
import { useState } from "react";
import { useTranslations } from "use-intl";

import { SearchField } from "@/components/search-field";
import { Button } from "@/components/ui/button";

import { useIcons } from "../model/hooks/use-icons";
import { IconGrid } from "../model/icon-grid";
import { Picker } from "./picker";

type IconPickerProps = { onPick: (name: string) => void };

export function IconPicker({ onPick }: IconPickerProps) {
  const t = useTranslations("Authoring.format");
  return (
    <Picker
      className="flex w-72 flex-col gap-2"
      trigger={
        <Button variant="outline" size="sm" className="my-1 w-full">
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
      <SearchField label={t("format.searchIcons")} value={query} onChange={setQuery} />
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
