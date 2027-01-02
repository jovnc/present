import {
  type Arrival,
  CameraMotion,
  PageEntrance,
  type PageShowing,
  Side,
  WHOLE,
} from "@present/figure";
import { FolderOpen } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import { Segment, SegmentedControl } from "@/components/ui/segmented-control";

import type { PageActions } from "../model/hooks/use-page-actions";
import { Section } from "./section";
import { WrittenInput } from "./written-input";

const ARRIVALS = {
  slide: { entrance: PageEntrance.Slide },
  pushFromRight: { entrance: PageEntrance.Push, from: Side.Right },
  pushFromLeft: { entrance: PageEntrance.Push, from: Side.Left },
  load: { entrance: PageEntrance.Load },
} as const satisfies Record<string, Arrival>;

type Area = (typeof AREAS)[number] | "other";

type ArrivalName = keyof typeof ARRIVALS;

const AREAS = [Side.Top, Side.Bottom, WHOLE] as const;

const MOTIONS = [CameraMotion.Zoom, CameraMotion.Fade, CameraMotion.Jump] as const;

const NAMES = ["slide", "pushFromRight", "pushFromLeft", "load"] as const;

export function PageFormat({ showing, actions }: { showing: PageShowing; actions: PageActions }) {
  const t = useTranslations("Authoring.webPage");
  const { page, step } = showing;
  const title = t("comesIn", { step: step + 1 });
  const { shown, aim, moveBy } = actions;
  const shows = t("shows", { step: shown.step + 1 });
  return (
    <>
      <Section title={t("address")}>
        <WrittenInput label={t("address")} written={page.name} onWrite={actions.change} />
        <Button
          variant="outline"
          size="sm"
          className="mt-1.5 w-full"
          onClick={actions.changeToChosen}
        >
          <FolderOpen />
          {t("choose")}
        </Button>
      </Section>
      <Section title={shows}>
        <SegmentedControl<Area>
          aria-label={shows}
          value={typeof shown.target === "string" ? shown.target : "other"}
          onValueChange={(area) => area !== "other" && aim(area)}
        >
          {AREAS.map((area) => (
            <Segment key={area} value={area} className="flex-1 justify-center px-1">
              {t(`areas.${area}`)}
            </Segment>
          ))}
        </SegmentedControl>
        <p className="pt-1.5 text-xs text-muted-foreground">{t("scrollHint")}</p>
      </Section>
      {shown.motion && (
        <Section title={t("getsThere")}>
          <SegmentedControl<CameraMotion>
            aria-label={t("getsThere")}
            value={shown.motion}
            onValueChange={moveBy}
          >
            {MOTIONS.map((motion) => (
              <Segment key={motion} value={motion} className="flex-1 justify-center">
                {t(`motions.${motion}`)}
              </Segment>
            ))}
          </SegmentedControl>
        </Section>
      )}
      {step > 0 && (
        <Section title={title}>
          <SegmentedControl<ArrivalName>
            aria-label={title}
            value={nameOf(showing)}
            onValueChange={(name) => actions.comeIn(ARRIVALS[name])}
            className="flex-col"
          >
            {NAMES.map((name) => (
              <Segment key={name} value={name}>
                {t(name)}
              </Segment>
            ))}
          </SegmentedControl>
        </Section>
      )}
    </>
  );
}

function nameOf(showing: PageShowing): ArrivalName {
  if (showing.entrance !== PageEntrance.Push) return showing.entrance;
  return showing.from === Side.Left ? "pushFromLeft" : "pushFromRight";
}
