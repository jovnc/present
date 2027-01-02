import type { ReactNode } from "react";

type SectionProps = { title: string; children: ReactNode };

export function Section({ title, children }: SectionProps) {
  return (
    <section
      aria-label={title}
      className="px-4 pt-3 pb-4 not-first-of-type:border-t first-of-type:pt-1"
    >
      <SectionHeading>{title}</SectionHeading>
      {children}
    </section>
  );
}

export function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-1.5 pb-1 text-xs font-medium text-muted-foreground">
      {children}
    </h3>
  );
}
