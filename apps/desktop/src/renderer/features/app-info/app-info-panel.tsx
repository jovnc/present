import { useState } from "react";
import { useTranslations } from "use-intl";

import type { AppInfo } from "#shared/features/app-info.contract";
import { Button } from "@/components/ui/button";

export function AppInfoPanel() {
  const t = useTranslations("AppInfo");
  const [info, setInfo] = useState<AppInfo>();

  return (
    <>
      <Button onClick={() => void window.api.getAppInfo().then(setInfo)}>{t("show")}</Button>
      {info && <p className="text-sm text-muted-foreground">{t("summary", info)}</p>}
    </>
  );
}
