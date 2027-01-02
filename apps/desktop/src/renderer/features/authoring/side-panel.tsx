import { PanelTab } from "@shared/features/settings/constants";
import { Code, Palette, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { useSettings } from "@/features/settings/hooks/use-settings";

type SidePanelProps = {
  format: ReactNode;
  animate: ReactNode;
  code: ReactNode;
  onOpen: (tab: PanelTab) => void;
};

const TABS = [
  { tab: PanelTab.Format, title: "format.title", Icon: Palette },
  { tab: PanelTab.Animate, title: "format.animate", Icon: Sparkles },
  { tab: PanelTab.Code, title: "code.title", Icon: Code },
] as const;

const SCROLLING = "min-h-0 flex-1 [scrollbar-width:thin] overflow-y-auto";

export function SidePanel({ format, animate, code, onOpen }: SidePanelProps) {
  const t = useTranslations("Authoring");
  const { showPanel, panelTab } = useSettings();
  return (
    <Tabs
      value={panelTab}
      onValueChange={onOpen}
      className={
        showPanel
          ? "row-span-2 flex min-h-0 w-[clamp(16rem,28vw,22.5rem)] flex-col border-l bg-sidebar"
          : "hidden"
      }
    >
      <TabsList aria-label={t("panel")} className="gap-1 border-b p-2">
        {TABS.map(({ tab, title, Icon }) => (
          <TabsTab key={tab} value={tab} className="flex-1 justify-center gap-1.5 px-1.5">
            <Icon />
            {t(title)}
          </TabsTab>
        ))}
      </TabsList>
      <TabsPanel value={PanelTab.Format} className={SCROLLING}>
        {format}
      </TabsPanel>
      <TabsPanel value={PanelTab.Animate} className={SCROLLING}>
        {animate}
      </TabsPanel>
      <TabsPanel
        value={PanelTab.Code}
        keepMounted
        className="flex min-h-0 flex-1 flex-col data-hidden:hidden"
      >
        {code}
      </TabsPanel>
    </Tabs>
  );
}
