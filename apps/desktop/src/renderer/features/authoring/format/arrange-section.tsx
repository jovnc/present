import { BringToFront, SendToBack } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { ALIGNMENTS, SPREADS } from "../model/alignments";
import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { Controls } from "./controls";
import { Row } from "./row";
import { Section } from "./section";
import type { SharedLook } from "./shared-look";

type ArrangeSectionProps = { look: SharedLook; onChange: Actions["change"] };

export function ArrangeSection({ look, onChange }: ArrangeSectionProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  return (
    <Section title={t("arrange")}>
      <Row label={t("order")}>
        <ToolButton {...command("bringToFront")}>
          <BringToFront />
        </ToolButton>
        <ToolButton {...command("sendToBack")}>
          <SendToBack />
        </ToolButton>
      </Row>
      <Row label={t("align")}>
        {ALIGNMENTS.map(({ name, Icon }) => (
          <ToolButton key={name} {...command(name)}>
            <Icon />
          </ToolButton>
        ))}
      </Row>
      <Row label={t("spread")}>
        {SPREADS.map(({ name, Icon }) => (
          <ToolButton key={name} {...command(name)}>
            <Icon />
          </ToolButton>
        ))}
      </Row>
      <Controls section="arrange" look={look} onChange={onChange} />
    </Section>
  );
}
