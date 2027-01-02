import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { CONTROLS } from "../model/controls";
import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { Row, SwitchRow } from "./row";
import type { SharedLook } from "./shared-look";
import { WrittenInput } from "./written-input";

type Control = (typeof CONTROLS)[number];

type ControlsProps = {
  section: Control["section"];
  look: SharedLook;
  onChange: Actions["change"];
};

export function controlsIn(section: Control["section"], { has }: SharedLook): Control[] {
  return CONTROLS.filter((control) => control.section === section && has(control.name));
}

export function Controls({ section, look, onChange }: ControlsProps) {
  const t = useTranslations("Authoring.format");
  const command = useCommands();
  const controls = controlsIn(section, look);
  const buttons = controls.filter((control) => control.kind === "button");
  const numbers = controls.filter((control) => control.kind === "number");
  return (
    <>
      {controls.map(
        ({ kind, name }) =>
          kind === "switch" && (
            <SwitchRow
              key={name}
              label={t(name)}
              isOn={look.isOn(name)}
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
              aria-pressed={look.isOn(name)}
              className="aria-pressed:bg-select/15"
            >
              <Icon />
            </ToolButton>
          ))}
        </Row>
      )}
      {numbers.map(({ name, unit, tidy }) => {
        const value = look.numberOf(name);
        const change = (next: number) => {
          if (Number.isFinite(next)) onChange(name, tidy(next));
        };
        return (
          <Row key={name} label={t(name)}>
            <WrittenInput
              label={t(name)}
              written={value === undefined ? "" : t(unit, { value: tidy(value) })}
              onStep={(by) => {
                if (value !== undefined) change(value + by);
              }}
              onWrite={(text) => change(Number.parseFloat(text))}
              className="w-16 text-center"
            />
          </Row>
        );
      })}
    </>
  );
}
