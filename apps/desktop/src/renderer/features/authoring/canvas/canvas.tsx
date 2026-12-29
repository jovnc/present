import { type Figure, frameAt } from "@present/figure";

import { cn } from "@/lib/utils";

import { Slide } from "../drawing/slide";

export function Canvas({ figure, isEnabled }: { figure: Figure; isEnabled: boolean }) {
  return (
    <div className="min-h-0 flex-1 bg-canvas p-6">
      <div className="[container-type:size] grid size-full place-items-center">
        <div className="relative w-[min(100cqw,calc(100cqh*16/9))]">
          <div
            className={cn(
              "overflow-hidden rounded-md shadow-md ring-1 ring-foreground/10",
              !isEnabled && "opacity-50",
            )}
          >
            <Slide frame={frameAt(figure, { step: 0, seconds: Infinity })} />
          </div>
        </div>
      </div>
    </div>
  );
}
