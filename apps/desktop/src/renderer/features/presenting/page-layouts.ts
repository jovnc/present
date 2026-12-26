import type { PageLayout } from "#shared/features/presentation.contract";

export type PageLayouts = ReturnType<typeof watchPageLayouts>;

type Wait = { until: (layout: PageLayout) => boolean; timeoutMs?: number; signal: AbortSignal };

export function watchPageLayouts() {
  let latest: PageLayout | null = null;
  let requested: string | null = null;
  const listeners = new Set<(layout: PageLayout) => void>();
  const stop = window.api.onPageLayout((layout) => {
    latest = layout;
    for (const listener of listeners) listener(layout);
  });

  const on = (listener: (layout: PageLayout) => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const wait = (page: string, { until, timeoutMs, signal }: Wait) => {
    const matches = (layout: PageLayout | null): layout is PageLayout =>
      layout !== null && layout.page === page && until(layout);
    return new Promise<PageLayout | null>((resolve) => {
      if (matches(latest) || signal.aborted) {
        resolve(signal.aborted ? null : latest);
        return;
      }
      const finish = (layout: PageLayout | null) => {
        off();
        clearTimeout(timer);
        signal.removeEventListener("abort", cancel);
        resolve(layout);
      };
      const cancel = () => finish(null);
      const off = on((layout) => {
        if (matches(layout)) finish(layout);
      });
      const timer = timeoutMs === undefined ? undefined : setTimeout(cancel, timeoutMs);
      signal.addEventListener("abort", cancel);
    });
  };

  const show = (page: string | null) => {
    if (page !== null && page !== requested) {
      requested = page;
      latest = null;
    }
    return window.api.showPage(page);
  };

  const replay = () => {
    if (latest) for (const listener of listeners) listener(latest);
  };

  return { on, wait, show, replay, stop };
}
