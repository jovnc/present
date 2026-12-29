import { type Figure, frameAt } from "@present/figure";
import { useTranslations } from "use-intl";

import { cn } from "@/lib/utils";

import { Slide } from "../drawing/slide";

type CanvasProps = { figure: Figure; step: number; isEnabled: boolean };

export function Canvas({ figure, step, isEnabled }: CanvasProps) {
  const t = useTranslations("Authoring");
  return (
    <div className="min-h-0 flex-1 bg-canvas p-6">
      <div className="[container-type:size] grid size-full place-items-center">
        <div className="relative w-[min(100cqw,calc(100cqh*16/9))]">
          <div
            className={cn(
              "overflow-hidden rounded-md shadow-md ring-1 ring-foreground/10 transition-opacity",
              !isEnabled &&
                "opacity-50 delay-500 group-has-[.cm-tooltip-autocomplete]/editor:opacity-100",
            )}
          >
            <Slide frame={frameAt(figure, { step, seconds: Infinity })} />
          </div>
          {isEnabled && figure.objects.length === 0 && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted-foreground">
              {t("canvas.empty")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
