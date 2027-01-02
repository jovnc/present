import { AArrowDown, AArrowUp } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { Controls, controlsIn } from "./controls";
import { fromFontSize } from "./font-size";
import { Row } from "./row";
import { Section } from "./section";
import type { SharedLook } from "./shared-look";
import { WrittenInput } from "./written-input";

type TextSectionProps = {
  look: SharedLook;
  onChange: Actions["change"];
};

export function TextSection({ look, onChange }: TextSectionProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  const { sizes } = look;
  if (!sizes && controlsIn("text", look).length === 0) return null;
  return (
    <Section title={t("text")}>
      {sizes && (
        <Row label={t("fontSize")}>
          <ToolButton {...command("smallerText")} disabled={sizes.smaller === undefined}>
            <AArrowDown />
          </ToolButton>
          <WrittenInput
            label={t("fontSize")}
            written={sizes.size === undefined ? "" : t("pixels", { size: sizes.size })}
            onWrite={(text) => {
              const size = Math.round(Number.parseFloat(text));
              if (size > 0) onChange("size", fromFontSize(size));
            }}
            className="w-16 text-center"
          />
          <ToolButton {...command("largerText")} disabled={sizes.larger === undefined}>
            <AArrowUp />
          </ToolButton>
        </Row>
      )}
      <Controls section="text" look={look} onChange={onChange} />
    </Section>
  );
}
