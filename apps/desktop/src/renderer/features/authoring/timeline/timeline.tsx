import { useState } from "react";
import { useTranslations } from "use-intl";

import { useSettings } from "@/features/settings/hooks/use-settings";

import { Resizer } from "./resizer";
import { TimelineHeader } from "./timeline-header";
import { TimelineView, type TimelineViewProps } from "./timeline-view";

const HEIGHT = { share: 0.28, least: 120, usual: 280, mostShare: 0.7 };

export function Timeline(props: TimelineViewProps) {
  const t = useTranslations("Authoring.timeline");
  const { showTimeline: isOpen } = useSettings();
  const [height, setHeight] = useState(() =>
    Math.min(HEIGHT.usual, window.innerHeight * HEIGHT.share),
  );
  const resize = (to: number) =>
    setHeight(Math.min(window.innerHeight * HEIGHT.mostShare, Math.max(HEIGHT.least, to)));

  return (
    <section
      aria-label={t("title")}
      className="relative col-start-2 flex max-h-[70vh] min-w-0 flex-col border-t bg-sidebar"
      style={{ height: isOpen ? height : undefined }}
    >
      {isOpen && <Resizer height={height} onResize={resize} />}
      <TimelineHeader figure={props.figure} transport={props.transport} isOpen={isOpen} />
      {isOpen && <TimelineView {...props} />}
    </section>
  );
}
