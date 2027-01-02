import { AArrowDown, AArrowUp } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { fromFontSize } from "./font-size";
import { Row, SwitchRow } from "./row";
import { Section } from "./section";
import type { TextSizes } from "./shared-look";
import { WrittenInput } from "./written-input";

type TextSectionProps = {
  bold: boolean | null;
  sizes: TextSizes | null;
  onChange: Actions["change"];
};

export function TextSection({ bold, sizes, onChange }: TextSectionProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  const { label, keys } = command("bold");
  if (bold === null && !sizes) return null;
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
      {bold !== null && (
        <SwitchRow
          label={label}
          keys={keys}
          isOn={bold}
          onChange={(isOn) => onChange("bold", isOn)}
        />
      )}
    </Section>
  );
}
