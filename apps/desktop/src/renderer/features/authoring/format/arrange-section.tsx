import {
  AlignHorizontalSpaceBetween,
  AlignVerticalSpaceBetween,
  BringToFront,
  SendToBack,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { ALIGNMENTS } from "../model/alignments";
import { useCommands } from "../model/use-commands";
import { Row } from "./row";
import { Section } from "./section";

export function ArrangeSection() {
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
        <ToolButton {...command("spreadAcross")}>
          <AlignHorizontalSpaceBetween />
        </ToolButton>
        <ToolButton {...command("spreadDown")}>
          <AlignVerticalSpaceBetween />
        </ToolButton>
      </Row>
    </Section>
  );
}
