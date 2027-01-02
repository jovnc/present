import { Shapes } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

import { IconSearch } from "../model/icon-search";
import { Picker } from "./picker";

type IconPickerProps = { onPick: (name: string) => void };

export function IconPicker({ onPick }: IconPickerProps) {
  const t = useTranslations("Authoring.format");
  return (
    <Picker
      trigger={
        <Button variant="outline" size="sm" className="my-1 w-full">
          <Shapes />
          {t("changeIcon")}
        </Button>
      }
    >
      {(close) => (
        <IconSearch
          tile={(name) => ({
            onClick: () => {
              onPick(name);
              close();
            },
          })}
        />
      )}
    </Picker>
  );
}
