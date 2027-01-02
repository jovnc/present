import { AArrowDown, AArrowUp } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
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
        <Row label={t("textSize")}>
          <ToolButton {...command("smallerText")} disabled={sizes.smaller === undefined}>
            <AArrowDown />
          </ToolButton>
          <WrittenInput
            label={t("textSize")}
            written={sizes.size?.toString() ?? ""}
            onWrite={(text) => {
              const size = Number(text);
              if (size > 0) onChange("size", size);
            }}
            className="w-12 text-center"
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
