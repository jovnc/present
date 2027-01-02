import type { ComponentProps } from "react";

type TileProps = ComponentProps<"button"> & { label: string };

export function Tile({ label, children, ...props }: TileProps) {
  return (
    <button
      type="button"
      className="flex flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] text-muted-foreground transition-opacity outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 aria-expanded:bg-select/15 aria-expanded:text-foreground aria-pressed:bg-select/15 aria-pressed:text-foreground"
      {...props}
    >
      {children}
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}
