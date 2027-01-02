import { watchPageLayouts } from "@/features/slide/pages/page-layouts";
import { PAGE_WAIT_MS, untilIssue } from "@/features/slide/pages/step-motion";

export async function pageReady(page: string | null, signal: AbortSignal): Promise<void> {
  if (page === null) return;
  const layouts = watchPageLayouts();
  await layouts.wait(page, {
    until: (layout) => layout.ready,
    timeoutMs: PAGE_WAIT_MS,
    signal: untilIssue(page, signal),
  });
  layouts.stop();
}
