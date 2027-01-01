import type { ComponentProps } from "react";

import { Hint } from "@/components/hint";
import { IconMarks } from "@/features/slide/icon-marks";
import { cn } from "@/lib/utils";

type IconGridProps = {
  names: readonly string[];
  tile: (name: string) => ComponentProps<"button">;
  className?: string;
};

export function IconGrid({ names, tile, className }: IconGridProps) {
  return (
    <div className={cn("grid grid-cols-6 gap-0.5", className)}>
      {names.map((name) => (
        <Hint key={name} label={name.replaceAll("-", " ")}>
          <button
            type="button"
            aria-label={name.replaceAll("-", " ")}
            className="grid aspect-square place-items-center rounded-md text-foreground/80 transition-opacity outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
            {...tile(name)}
          >
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="size-5 fill-none stroke-current stroke-[1.6]"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <IconMarks name={name} />
            </svg>
          </button>
        </Hint>
      ))}
    </div>
  );
}
