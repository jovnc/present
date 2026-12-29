import type { Figure, FigureObject } from "@present/figure";
import {
  AArrowDown,
  AArrowUp,
  Bold,
  Copy,
  Group,
  PaintBucket,
  SquareDashed,
  Trash2,
  Ungroup,
} from "lucide-react";
import type { ComponentProps } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { areIcons } from "../object-kinds";
import { isGrouped } from "../selection";
import type { Actions } from "../use-actions";
import { useCommands } from "../use-commands";
import { AnimateMenu } from "./animate-menu";
import { ArrangeMenu } from "./arrange-menu";
import { ColorPicker } from "./color-picker";
import { DataFields } from "./data-fields";
import { IconPicker } from "./icon-picker";
import { sharedLook, type TextSizes } from "./shared-look";

type SelectionBarProps = {
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  actions: Actions;
};

export function SelectionBar({ figure, step, selected, actions }: SelectionBarProps) {
  const t = useTranslations("Authoring.toolbar");
  const { change } = actions;
  const command = useCommands();
  const { setting, bold, text } = sharedLook(figure, step, selected);
  const [solid, dashed] = [setting("solid"), setting("dashed")];
  const [only, ...others] = selected;

  return (
    <div role="toolbar" aria-label={t("selection")} className="flex items-center gap-0.5">
      <ColorPicker value={setting("color")} onPick={(color) => change("color", color)} />
      {areIcons(selected) && <IconPicker onPick={(name) => change("text", name)} />}
      {typeof solid === "boolean" && (
        <Toggle label={t("filled")} isOn={solid} onClick={() => change("solid", !solid)}>
          <PaintBucket />
        </Toggle>
      )}
      {typeof dashed === "boolean" && (
        <Toggle label={t("dashed")} isOn={dashed} onClick={() => change("dashed", !dashed)}>
          <SquareDashed />
        </Toggle>
      )}
      {typeof bold === "boolean" && (
        <Toggle {...command("bold")} isOn={bold}>
          <Bold />
        </Toggle>
      )}
      {text && <TextSize {...text} />}
      {only && others.length === 0 && <DataFields object={only} actions={actions} />}
      <Separator />
      <AnimateMenu figure={figure} step={step} selected={selected} onPick={actions.animate} />
      <ArrangeMenu />
      <Separator />
      {isGrouped(figure, selected) ? (
        <ToolButton {...command("ungroup")}>
          <Ungroup />
        </ToolButton>
      ) : (
        <ToolButton {...command("group")}>
          <Group />
        </ToolButton>
      )}
      <ToolButton {...command("duplicate")}>
        <Copy />
      </ToolButton>
      <ToolButton {...command("delete")} className="hover:bg-destructive/10 hover:text-destructive">
        <Trash2 />
      </ToolButton>
    </div>
  );
}

function TextSize({ size, smaller, larger }: TextSizes) {
  const t = useTranslations("Authoring.toolbar");
  const command = useCommands();
  return (
    <>
      <ToolButton {...command("smallerText")} disabled={smaller === undefined}>
        <AArrowDown />
      </ToolButton>
      <span title={t("textSize")} className="min-w-5 text-center text-xs tabular-nums">
        {size ?? "–"}
      </span>
      <ToolButton {...command("largerText")} disabled={larger === undefined}>
        <AArrowUp />
      </ToolButton>
    </>
  );
}

function Toggle({ isOn, ...button }: ComponentProps<typeof ToolButton> & { isOn: boolean }) {
  return (
    <ToolButton
      aria-pressed={isOn}
      className="aria-pressed:bg-select/15 aria-pressed:text-select"
      {...button}
    />
  );
}

function Separator() {
  return <span className="mx-0.5 h-5 w-px bg-border" />;
}
