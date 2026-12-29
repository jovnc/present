import type { Figure, FigureObject } from "@present/figure";
import {
  BoxSelect,
  BringToFront,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Group,
  SendToBack,
  Trash2,
  Ungroup,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { MenuItem } from "@/components/menu-item";
import { ContextMenuContent, ContextMenuSeparator } from "@/components/ui/context-menu";
import { showKeys } from "@/features/settings/keys";

import { isGrouped } from "../selection";
import type { Actions } from "../use-actions";
import { useCommands } from "../use-commands";

type SelectionMenuProps = {
  figure: Figure;
  selected: readonly FigureObject[];
  actions: Actions;
};

export function SelectionMenu({ figure, selected, actions }: SelectionMenuProps) {
  const t = useTranslations("Authoring");
  const command = useCommands();
  const paste = (
    <MenuItem
      icon={<ClipboardPaste />}
      label={t("canvas.paste")}
      keys={showKeys("Mod+V")}
      onClick={() => void navigator.clipboard.readText().then(actions.paste)}
    />
  );
  if (selected.length === 0) {
    return (
      <ContextMenuContent>
        {paste}
        <MenuItem
          icon={<BoxSelect />}
          label={t("canvas.selectAll")}
          keys={showKeys("Mod+A")}
          onClick={actions.selectAll}
        />
      </ContextMenuContent>
    );
  }
  return (
    <ContextMenuContent>
      <MenuItem
        icon={<Copy />}
        label={t("canvas.copy")}
        keys={showKeys("Mod+C")}
        onClick={() => void navigator.clipboard.writeText(actions.copy())}
      />
      {paste}
      <MenuItem icon={<CopyPlus />} {...command("duplicate")} />
      <ContextMenuSeparator />
      <MenuItem icon={<BringToFront />} {...command("bringToFront")} />
      <MenuItem icon={<SendToBack />} {...command("sendToBack")} />
      {isGrouped(figure, selected) ? (
        <MenuItem icon={<Ungroup />} {...command("ungroup")} />
      ) : (
        <MenuItem icon={<Group />} {...command("group")} />
      )}
      <ContextMenuSeparator />
      <MenuItem icon={<Trash2 />} {...command("delete")} />
    </ContextMenuContent>
  );
}
