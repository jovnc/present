import { PanelTab } from "@shared/features/settings/constants";
import { CodeXml, SlidersHorizontal } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { useSettings } from "@/features/settings/hooks/use-settings";

type SidePanelProps = { format: ReactNode; code: ReactNode };

export function SidePanel({ format, code }: SidePanelProps) {
  const t = useTranslations("Authoring");
  const { showPanel, panelTab } = useSettings();
  return (
    <Tabs
      value={panelTab}
      onValueChange={(tab: PanelTab) => void window.api.changeSettings({ panelTab: tab })}
      className={
        showPanel
          ? "row-span-2 flex min-h-0 w-[clamp(16rem,28vw,22.5rem)] flex-col border-l bg-background"
          : "hidden"
      }
    >
      <TabsList aria-label={t("panel")} className="gap-1 border-b p-2">
        <TabsTab value={PanelTab.Format} className="flex-1 justify-center">
          <SlidersHorizontal />
          {t("format.title")}
        </TabsTab>
        <TabsTab value={PanelTab.Code} className="flex-1 justify-center">
          <CodeXml />
          {t("code.title")}
        </TabsTab>
      </TabsList>
      <TabsPanel
        value={PanelTab.Format}
        className="min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto"
      >
        {format}
      </TabsPanel>
      <TabsPanel
        value={PanelTab.Code}
        keepMounted
        className="flex min-h-0 flex-1 flex-col pt-2 data-hidden:hidden"
      >
        {code}
      </TabsPanel>
    </Tabs>
  );
}
