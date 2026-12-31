import type { FigureObject } from "@present/figure";
import { useTranslations } from "use-intl";

import { areIcons } from "../model/selection";
import type { Actions } from "../model/use-actions";
import { ColorPicker } from "./color-picker";
import { IconPicker } from "./icon-picker";
import { SwitchRow } from "./row";
import { Section } from "./section";
import type { sharedLook } from "./shared-look";

type StyleSectionProps = {
  look: ReturnType<typeof sharedLook>;
  selected: readonly FigureObject[];
  onChange: Actions["change"];
};

export function StyleSection({ look, selected, onChange }: StyleSectionProps) {
  const t = useTranslations("Authoring.format");
  const { color, solid, dashed } = look;
  return (
    <Section title={t("style")}>
      <ColorPicker value={color} onPick={(picked) => onChange("color", picked)} />
      {areIcons(selected) && <IconPicker onPick={(name) => onChange("text", name)} />}
      {solid !== null && (
        <SwitchRow label={t("filled")} isOn={solid} onChange={(isOn) => onChange("solid", isOn)} />
      )}
      {dashed !== null && (
        <SwitchRow
          label={t("dashed")}
          isOn={dashed}
          onChange={(isOn) => onChange("dashed", isOn)}
        />
      )}
    </Section>
  );
}
