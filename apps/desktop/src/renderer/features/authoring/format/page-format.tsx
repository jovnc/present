import { type Arrival, PageEntrance, type PageShowing, Side } from "@present/figure";
import { FolderOpen } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import { Segment, SegmentedControl } from "@/components/ui/segmented-control";

import type { PageActions } from "../model/use-page-actions";
import { Section } from "./section";
import { WrittenInput } from "./written-input";

const ARRIVALS = {
  slide: { entrance: PageEntrance.Slide },
  pushFromRight: { entrance: PageEntrance.Push, from: Side.Right },
  pushFromLeft: { entrance: PageEntrance.Push, from: Side.Left },
  load: { entrance: PageEntrance.Load },
} as const satisfies Record<string, Arrival>;

type ArrivalName = keyof typeof ARRIVALS;

const NAMES = ["slide", "pushFromRight", "pushFromLeft", "load"] as const;

export function PageFormat({ showing, actions }: { showing: PageShowing; actions: PageActions }) {
  const t = useTranslations("Authoring.webPage");
  const { page, step } = showing;
  const title = t("comesIn", { step: step + 1 });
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
