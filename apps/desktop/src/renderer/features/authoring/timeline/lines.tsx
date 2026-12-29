import type { Scale } from "./scale";

type LinesProps = { scale: Scale; head: number | null };

export function Lines({ scale, head }: LinesProps) {
  return (
    <div className="pointer-events-none absolute inset-y-0 left-42">
      {scale.sections.slice(1).map(({ step, x }) => (
        <span key={step} className="absolute inset-y-0 w-px bg-border" style={{ left: x }} />
      ))}
      {head !== null && (
        <span className="absolute inset-y-0 w-px bg-foreground" style={{ left: head }} />
      )}
    </div>
  );
}
