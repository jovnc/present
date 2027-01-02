import { FolderOpen } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";

export function ImageForm({ onChoose }: { onChoose: () => void }) {
  const t = useTranslations("Authoring.image");
  return (
    <div className="flex w-56 flex-col items-start gap-2 p-1 text-sm">
      <Button variant="outline" size="sm" onClick={onChoose}>
        <FolderOpen />
        {t("choose")}
      </Button>
      <p className="text-xs text-muted-foreground">{t("hint")}</p>
    </div>
  );
}
