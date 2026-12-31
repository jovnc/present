import type { ReactNode } from "react";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="border-t px-4 pt-2.5 pb-3">
      <h3 className="pb-1 text-xs font-medium text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}
