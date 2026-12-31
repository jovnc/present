import { MousePointerClick } from "lucide-react";
import { memo } from "react";
import { useTranslations } from "use-intl";

import { Hint } from "@/components/hint";

import { type Scale, ticksIn } from "./scale";

export const Ruler = memo(function Ruler({ scale }: { scale: Scale }) {
  const t = useTranslations("Authoring.timeline");
  return (
    <div data-time="ruler" className="relative h-5 cursor-col-resize text-[10px]">
      {scale.sections.map((section) => (
        <div key={section.step}>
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
          {section.step < scale.sections.length - 1 && (
            <Hint label={t("waits")} side="top">
              <span
                className="absolute top-1 text-muted-foreground/70"
                style={{ left: section.x + section.width - 15 }}
              >
                <MousePointerClick className="size-3" />
              </span>
            </Hint>
          )}
        </div>
      ))}
    </div>
  );
});
