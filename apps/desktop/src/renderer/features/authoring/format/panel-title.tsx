import type { FigureObject, Play } from "@present/figure";
import { Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslations } from "use-intl";

import { ToolButton } from "@/components/tool-button";

import { KINDS } from "../model/appearance";
import { useAnimationLabel } from "../model/hooks/use-animation-label";
import { useCommands } from "../model/hooks/use-commands";
import { useThingsLabel } from "../model/hooks/use-things-label";

type PanelTitleProps = { icon?: ReactNode; canDelete?: boolean; children: string };

export function PanelTitle({ icon, canDelete = true, children }: PanelTitleProps) {
  const command = useCommands();
  return (
    <div className="flex h-11 items-center justify-between gap-2 pr-2 pl-4">
      <h2 className="flex min-w-0 items-center gap-2 text-sm font-medium [&_svg]:size-4 [&_svg]:shrink-0">
        {icon}
        <span className="truncate">{children}</span>
      </h2>
      {canDelete && (
        <ToolButton {...command("delete")} side="bottom">
          <Trash2 />
        </ToolButton>
      )}
    </div>
  );
}

type SelectionTitleProps = { selected: readonly FigureObject[]; play?: Play | null };

export function SelectionTitle({ selected, play }: SelectionTitleProps) {
  const t = useTranslations("Authoring");
  const animationLabel = useAnimationLabel();
  const thingsLabel = useThingsLabel();
  const [first, ...others] = selected;
  if (!first) return null;
  const { kind } = first.shape;
  const { Icon } = KINDS[kind];
  const things =
    others.length === 0
      ? t(`elements.names.${kind}`)
      : t("format.several", { count: selected.length });
  return (
    <PanelTitle icon={others.length === 0 && <Icon />}>
      {play
        ? t("format.animationOf", {
            name: animationLabel(play.name, play.objects),
            things: thingsLabel(play.objects),
          })
        : things}
    </PanelTitle>
  );
}
