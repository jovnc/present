import { MousePointerClick } from "lucide-react";
import { memo } from "react";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";
import { cn } from "@/lib/utils";

import { type Scale, ticksIn } from "./scale";

type RulerProps = { scale: Scale; step: number };

export const Ruler = memo(function Ruler({ scale, step }: RulerProps) {
  const t = useTranslations("Authoring.timeline");
  return (
    <div data-time="ruler" className="relative h-10 cursor-col-resize text-[10px]">
      {scale.sections.map((section, index) => (
        <div key={section.step}>
          <div
            className={cn("absolute inset-y-0 pt-1 pr-5", index > 0 && "border-l")}
            style={{ left: section.x, width: section.width }}
          >
            <span
              className={cn(
                "sticky left-42 block w-max px-2 text-xs",
                section.step === step ? "font-medium" : "text-muted-foreground",
              )}
            >
              {t("stepName", { step: section.step + 1 })}
            </span>
            {index < scale.sections.length - 1 && (
              <Hint label={t("waits")} side="top">
                <span className="absolute top-1.5 right-1 text-muted-foreground">
                  <MousePointerClick className="size-3" />
                </span>
              </Hint>
            )}
          </div>
          {ticksIn(section, scale.perSecond).map(({ x, seconds, isMain }) => (
            <span
              key={seconds}
              className="pointer-events-none absolute bottom-0 w-px bg-foreground/20"
              style={{ left: x, height: isMain ? 6 : 3 }}
            >
              {isMain && (
                <span className="absolute bottom-1.5 left-0 -translate-x-1/2 leading-3 text-muted-foreground tabular-nums first:translate-x-0">
                  {t("seconds", { seconds })}
                </span>
              )}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
});
