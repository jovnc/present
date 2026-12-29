import { Keyboard, SlidersHorizontal, X } from "lucide-react";
import { type ReactNode, useEffect, useEffectEvent } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

import { GeneralPage } from "./general-page";
import { SettingsPage, type SettingsView } from "./settings-view";
import { ShortcutsPage } from "./shortcuts-page";

const PAGES = [
  { name: SettingsPage.General, Icon: SlidersHorizontal },
  { name: SettingsPage.Shortcuts, Icon: Keyboard },
];

type SettingsDialogProps = { view: SettingsView; onChange: (view: SettingsView) => void };

export function SettingsDialog({ view, onChange }: SettingsDialogProps) {
  const t = useTranslations("Settings");
  const openFromMenu = useEffectEvent(() => {
    if (!view.isOpen) onChange({ isOpen: true, page: SettingsPage.General });
  });
  useEffect(() => window.api.onOpenSettings(() => openFromMenu()), []);

  return (
    <Dialog open={view.isOpen} onOpenChange={(isOpen) => onChange({ ...view, isOpen })}>
      <DialogContent className="h-136 max-h-[calc(100vh-3rem)] w-184 max-w-[calc(100vw-3rem)]">
        <Tabs
          orientation="vertical"
          value={view.page}
          onValueChange={(page: SettingsPage) => onChange({ ...view, page })}
          className="grid size-full grid-cols-[12.5rem_minmax(0,1fr)] grid-rows-[minmax(0,1fr)]"
        >
          <div className="border-r bg-sidebar p-2.5">
            <DialogTitle className="flex h-8 items-center px-2">{t("title")}</DialogTitle>
            <TabsList aria-label={t("title")} className="mt-1 gap-0.5">
              {PAGES.map(({ name, Icon }) => (
                <TabsTab key={name} value={name}>
                  <Icon />
                  {t(name)}
                </TabsTab>
              ))}
            </TabsList>
          </div>
          <TabsPanel value={SettingsPage.General} className="flex min-h-0 flex-col">
            <PageHeader title={t("general")} />
            <GeneralPage />
          </TabsPanel>
          <TabsPanel value={SettingsPage.Shortcuts} className="flex min-h-0 flex-col">
            <PageHeader title={t("shortcuts")} />
            <ShortcutsPage />
          </TabsPanel>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}

function PageHeader({ title }: { title: ReactNode }) {
  const t = useTranslations("Settings");
  return (
    <header className="flex h-13 shrink-0 items-center justify-between pr-2.5 pl-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      <DialogClose
        aria-label={t("close")}
        render={<Button variant="ghost" size="icon-sm" className="text-muted-foreground" />}
      >
        <X />
      </DialogClose>
    </header>
  );
}
