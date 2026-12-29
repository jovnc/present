import type { Figure, FigureObject } from "@present/figure";
import { Copy, Group, Trash2, Ungroup } from "lucide-react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { isGrouped } from "../selection";
import { useCommands } from "../use-commands";
import { ArrangeMenu } from "./arrange-menu";

type SelectionBarProps = { figure: Figure; selected: readonly FigureObject[] };

export function SelectionBar({ figure, selected }: SelectionBarProps) {
  const t = useTranslations("Authoring.toolbar");
  const command = useCommands();
  return (
    <div role="toolbar" aria-label={t("selection")} className="flex items-center gap-0.5">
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

function Separator() {
  return <span className="mx-0.5 h-5 w-px bg-border" />;
}
