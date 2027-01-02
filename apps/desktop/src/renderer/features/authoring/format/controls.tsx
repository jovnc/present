import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { CONTROLS } from "../model/controls";
import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { Row, SwitchRow } from "./row";
import type { SharedLook } from "./shared-look";

type Control = (typeof CONTROLS)[number];

type ControlsProps = {
  section: Control["section"];
  look: SharedLook;
  onChange: Actions["change"];
};

export function controlsIn(section: Control["section"], { isOn }: SharedLook): Control[] {
  return CONTROLS.filter((control) => control.section === section && isOn(control.name) !== null);
}

export function Controls({ section, look, onChange }: ControlsProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  const controls = controlsIn(section, look);
  const buttons = controls.filter((control) => control.kind === "button");
  return (
    <>
      {controls.map(
        ({ kind, name }) =>
          kind === "switch" && (
            <SwitchRow
              key={name}
              label={t(name)}
              isOn={look.isOn(name) === true}
              onChange={(next) => onChange(name, next)}
            />
          ),
      )}
      {buttons.length > 0 && (
        <Row label={t("textStyle")}>
          {buttons.map(({ name, Icon }) => (
            <ToolButton
              key={name}
              {...command(name)}
              aria-pressed={look.isOn(name) === true}
              className="aria-pressed:bg-select/15"
            >
              <Icon />
            </ToolButton>
          ))}
        </Row>
      )}
    </>
  );
}
