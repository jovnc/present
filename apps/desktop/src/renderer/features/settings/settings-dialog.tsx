import { X } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";

import { GeneralPage } from "./general-page";

type SettingsDialogProps = { isOpen: boolean; onChange: (isOpen: boolean) => void };

export function SettingsDialog({ isOpen, onChange }: SettingsDialogProps) {
  const t = useTranslations("Settings");
  useEffect(() => window.api.onOpenSettings(() => onChange(true)), [onChange]);

  return (
    <Dialog open={isOpen} onOpenChange={onChange}>
      <DialogContent className="flex max-h-[calc(100vh-3rem)] w-136 max-w-[calc(100vw-3rem)] flex-col">
        <header className="flex h-13 shrink-0 items-center justify-between pr-2.5 pl-5">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogClose
            aria-label={t("close")}
            render={<Button variant="ghost" size="icon-sm" className="text-muted-foreground" />}
          >
            <X />
          </DialogClose>
        </header>
        <GeneralPage />
      </DialogContent>
    </Dialog>
  );
}
