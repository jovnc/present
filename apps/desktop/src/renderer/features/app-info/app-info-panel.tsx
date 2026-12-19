import { useState } from "react";

import type { AppInfo } from "#shared/features/app-info.contract";
import { Button } from "@/components/ui/button";

export function AppInfoPanel() {
  const [info, setInfo] = useState<AppInfo>();

  return (
    <>
      <Button onClick={() => void window.api.getAppInfo().then(setInfo)}>Show app info</Button>
      {info && (
        <p className="text-sm text-muted-foreground">
          {info.name} v{info.version} on {info.platform}
        </p>
      )}
    </>
  );
}
