import type { PageIssue } from "@shared/features/presenting/ipc";
import { useEffect, useState } from "react";

export function usePageIssue(page: string | null) {
  const [latest, setLatest] = useState<PageIssue | null>(null);
  useEffect(() => window.api.onPageIssue(setLatest), []);
  return latest?.page === page ? latest.code : null;
}
