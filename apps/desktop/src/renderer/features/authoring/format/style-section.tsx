import type { FigureObject } from "@present/figure";
import { Paintbrush, PaintRoller } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import type { CommandName } from "@/features/commands/commands";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { areIcons } from "../model/selection";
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
  const { color, isOn } = look;
  const [solid, dashed] = [isOn("solid"), isOn("dashed")];
  return (
    <Section title={t("style")}>
      <ColorPicker value={color} onPick={(picked) => onChange("color", picked)} />
      {areIcons(selected) && <IconPicker onPick={(name) => onChange("text", name)} />}
      {solid !== null && (
        <SwitchRow label={t("filled")} isOn={solid} onChange={(next) => onChange("solid", next)} />
      )}
      {dashed !== null && (
        <SwitchRow
          label={t("dashed")}
          isOn={dashed}
          onChange={(next) => onChange("dashed", next)}
        />
      )}
      <div className="mt-2 grid grid-cols-2 gap-2">
        <StyleButton name="copyStyle" Icon={Paintbrush} />
        <StyleButton name="pasteStyle" Icon={PaintRoller} />
      </div>
    </Section>
  );
}

function StyleButton({ name, Icon }: { name: CommandName; Icon: typeof Paintbrush }) {
  const { label, keys: _keys, ...button } = useCommands()(name);
  return (
    <Button variant="outline" size="sm" {...button}>
      <Icon />
      {label}
    </Button>
  );
}
