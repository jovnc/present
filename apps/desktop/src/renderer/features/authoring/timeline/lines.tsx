import type { Moment } from "@present/figure";

import { type Scale, xOf } from "./scale";

type LinesProps = {
  scale: Scale;
  into: number | null;
  head: number | null;
  mark: Moment | null;
};

export function Lines({ scale, into, head, mark }: LinesProps) {
  const section = into === null ? undefined : scale.sections[into];
  return (
    <div className="pointer-events-none absolute inset-y-0 left-42">
      {scale.sections.slice(1).map(({ step, x }) => (
        <span key={step} className="absolute inset-y-0 w-px bg-border" style={{ left: x }} />
      ))}
      {section && (
        <span
          className="absolute inset-y-0 bg-select/10"
          style={{ left: section.x, width: section.width }}
        />
      )}
      {mark && (
        <span className="absolute inset-y-0 w-px bg-guide" style={{ left: xOf(scale, mark) }} />
      )}
      {head !== null && (
        <span className="absolute inset-y-0 w-px bg-foreground" style={{ left: head }} />
      )}
    </div>
  );
}
