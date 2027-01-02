import type { PageLayout } from "@shared/features/presenting/ipc";
import { useCallback, useEffect, useRef } from "react";

export function usePageHeight() {
  const latest = useRef<PageLayout>(null);
  useEffect(() => {
    const stops = [
      window.api.onPageLayout((layout) => {
        latest.current = layout;
      }),
      window.api.onPageIssue(({ page, code }) => {
        if (code !== null && latest.current?.page === page) latest.current = null;
      }),
    ];
    return () => {
      for (const stop of stops) stop();
    };
  }, []);
  return useCallback(
    (page: string) => (latest.current?.page === page ? latest.current.height : null),
    [],
  );
}
