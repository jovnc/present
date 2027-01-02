import type { FigureObject } from "@present/figure";
import { Paintbrush, PaintRoller } from "lucide-react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/ui/button";
import type { CommandName } from "@/features/commands/commands";

import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { areIcons, canStyle } from "../model/selection";
import { ColorPicker } from "./color-picker";
import { Controls } from "./controls";
import { IconPicker } from "./icon-picker";
import { Section } from "./section";
import type { SharedLook } from "./shared-look";

type StyleSectionProps = {
  look: SharedLook;
  selected: readonly FigureObject[];
  onChange: Actions["change"];
};

export function StyleSection({ look, selected, onChange }: StyleSectionProps) {
  const t = useTranslations("Authoring.format");
  if (!canStyle(selected)) return null;
  return (
    <Section title={t("style")}>
      {look.hasColor && (
        <ColorPicker value={look.color} onPick={(picked) => onChange("color", picked)} />
      )}
      {areIcons(selected) && <IconPicker onPick={(name) => onChange("text", name)} />}
      <Controls section="style" look={look} onChange={onChange} />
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
