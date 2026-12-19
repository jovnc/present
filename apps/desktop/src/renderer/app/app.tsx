import { useTranslations } from "use-intl";

import { AppInfoPanel } from "@/features/app-info/app-info-panel";

export function App() {
  const t = useTranslations("App");

  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <AppInfoPanel />
    </main>
  );
}
