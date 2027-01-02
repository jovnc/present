import { AArrowDown, AArrowUp } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { TEXT_STYLES } from "../model/text-styles";
import { fromFontSize } from "./font-size";
import { Row } from "./row";
import { Section } from "./section";
import type { sharedLook } from "./shared-look";
import { WrittenInput } from "./written-input";

type TextSectionProps = {
  look: ReturnType<typeof sharedLook>;
  onChange: Actions["change"];
};

export function TextSection({ look, onChange }: TextSectionProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  const { sizes, isOn } = look;
  const styles = TEXT_STYLES.filter(({ name }) => isOn(name) !== null);
  if (styles.length === 0 && !sizes) return null;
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
      {styles.length > 0 && (
        <Row label={t("textStyle")}>
          {styles.map(({ name, Icon }) => (
            <ToolButton
              key={name}
              {...command(name)}
              aria-pressed={isOn(name) === true}
              className="aria-pressed:bg-select/15"
            >
              <Icon />
            </ToolButton>
          ))}
        </Row>
      )}
    </Section>
  );
}
