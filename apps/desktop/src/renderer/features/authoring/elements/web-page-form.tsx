import { FolderOpen } from "lucide-react";
import { type FormEvent, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

type WebPageFormProps = { onAdd: (typed: string) => void; onChoose: () => void };

export function WebPageForm({ onAdd, onChoose }: WebPageFormProps) {
  const t = useTranslations("Authoring.webPage");
  const [typed, setTyped] = useState("");
  const isEmpty = typed.trim() === "";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isEmpty) onAdd(typed);
  };
  return (
    <form onSubmit={submit} className="flex w-64 flex-col gap-2 p-1 text-sm">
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
