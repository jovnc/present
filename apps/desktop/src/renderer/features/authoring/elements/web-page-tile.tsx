import { FolderOpen, Globe } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

import { Tile } from "../model/tile";

type WebPageTileProps = {
  isOpen: boolean;
  isEnabled: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onAdd: (typed: string) => void;
  onChoose: () => void;
};

export function WebPageTile({ isOpen, isEnabled, onOpenChange, ...props }: WebPageTileProps) {
  const t = useTranslations("Authoring");
  const thenClose = (act: () => void) => () => {
    onOpenChange(false);
    act();
  };
  return (
    <Popover open={isOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger render={<Tile label={t("elements.names.WebPage")} disabled={!isEnabled} />}>
        <span className="grid aspect-4/3 w-full place-items-center">
          <Globe className="size-6 stroke-[1.4]" />
        </span>
      </PopoverTrigger>
      <PopoverContent side="right" className="w-72 p-3">
        <AddressForm
          onAdd={(typed) => thenClose(() => props.onAdd(typed))()}
          onChoose={thenClose(props.onChoose)}
        />
      </PopoverContent>
    </Popover>
  );
}

type AddressFormProps = Pick<WebPageTileProps, "onAdd" | "onChoose">;

function AddressForm({ onAdd, onChoose }: AddressFormProps) {
  const t = useTranslations("Authoring.webPage");
  const [typed, setTyped] = useState("");
  const isEmpty = typed.trim() === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isEmpty) onAdd(typed);
  };
  return (
    <form onSubmit={submit} className="flex flex-col gap-2 text-sm">
      <label className="flex flex-col gap-1.5">
        {t("linkOrFile")}
        <input
          value={typed}
          placeholder={t("example")}
          spellCheck={false}
          onChange={({ target }) => setTyped(target.value)}
          className="h-8 w-full rounded-lg border border-transparent bg-field px-2 outline-none placeholder:text-muted-foreground focus:border-ring"
        />
      </label>
      <div className="flex justify-between gap-2">
        <Button variant="outline" size="sm" onClick={onChoose}>
          <FolderOpen />
          {t("choose")}
        </Button>
        <Button type="submit" size="sm" disabled={isEmpty}>
          {t("add")}
        </Button>
      </div>
    </form>
  );
}
