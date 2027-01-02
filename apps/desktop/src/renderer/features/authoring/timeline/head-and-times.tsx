import type { Timing } from "@present/figure";
import { useTranslations } from "use-intl";

import { inHundredths } from "../model/seconds";
import { type Scale, xOf } from "./scale";

type HeadAndTimesProps = { scale: Scale; head: number; dragged: Timing | null };

export function HeadAndTimes({ scale, head, dragged }: HeadAndTimesProps) {
  const t = useTranslations("Authoring.timeline");
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5">
      <span
        data-playhead
        className="absolute top-1 bottom-0 w-2.5 -translate-x-1/2 rounded-t-sm rounded-b-full bg-foreground"
        style={{ left: head + 0.5 }}
      />
      {dragged && (
        <span
          className="absolute inset-y-0 grid place-items-center rounded-sm bg-select/20 text-xs"
          style={{
            left: xOf(scale, { step: dragged.step, seconds: dragged.start }),
            width: (dragged.end - dragged.start) * scale.perSecond,
          }}
        >
          <span className="rounded-sm bg-select px-1.5 whitespace-nowrap text-white tabular-nums">
            {t("span", { start: inHundredths(dragged.start), end: inHundredths(dragged.end) })}
          </span>
        </span>
      )}
    </div>
  );
}
