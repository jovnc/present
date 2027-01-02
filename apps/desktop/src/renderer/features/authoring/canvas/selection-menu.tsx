import {
  type Figure,
  type FigureObject,
  ObjectKind,
  type Point,
  takesTyping,
} from "@present/figure";
import {
  ArrowRight,
  BoxSelect,
  BringToFront,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Group,
  Paintbrush,
  PaintRoller,
  Pencil,
  Scissors,
  SendToBack,
  Trash2,
  Ungroup,
} from "lucide-react";
import { useTranslations } from "use-intl";

import { MenuItem } from "@/components/menu-item";
import { ContextMenuContent, ContextMenuSeparator } from "@/components/ui/context-menu";
import { showKeys } from "@/features/commands/keys";

import { readClipboard } from "../model/clipboard";
import type { Actions } from "../model/hooks/use-actions";
import { useCommands } from "../model/hooks/use-commands";
import { canCut, canJoin, isGrouped } from "../model/selection";
import { AlignMenu, AnimateMenu, TableMenu } from "./submenus";

type SelectionMenuProps = {
  at: Point | undefined;
  figure: Figure;
  step: number;
  selected: readonly FigureObject[];
  hasPage: boolean;
  actions: Actions;
  onEdit: (object: FigureObject) => void;
};

export function SelectionMenu({ figure, step, selected, ...props }: SelectionMenuProps) {
  const { hasPage, actions, onEdit } = props;
  const t = useTranslations("Authoring");
  const command = useCommands();
  const [only, ...others] = selected;
  const paste = (
    <MenuItem
      icon={<ClipboardPaste />}
      label={t("canvas.paste")}
      keys={showKeys("Mod+V")}
      onClick={() => void readClipboard().then((pasted) => actions.paste(pasted, props.at))}
    />
  );
  if (!only) {
    return (
      <ContextMenuContent>
        {paste}
        <MenuItem
          icon={<BoxSelect />}
          label={t("canvas.selectAll")}
          keys={showKeys("Mod+A")}
          onClick={actions.selectAll}
        />
        {hasPage && (
          <>
            <ContextMenuSeparator />
            <MenuItem icon={<Trash2 />} {...command("delete")} />
          </>
        )}
      </ContextMenuContent>
    );
  }
  return (
    <ContextMenuContent>
      {others.length === 0 && takesTyping(only) && (
        <MenuItem
          icon={<Pencil />}
          label={t("value" in only.shape ? "canvas.editValue" : "canvas.editText")}
          onClick={() => onEdit(only)}
        />
      )}
      <MenuItem
        icon={<Scissors />}
        label={t("canvas.cut")}
        keys={showKeys("Mod+X")}
        disabled={!canCut(selected)}
        onClick={() => void navigator.clipboard.writeText(actions.cut())}
      />
      <MenuItem
        icon={<Copy />}
        label={t("canvas.copy")}
        keys={showKeys("Mod+C")}
        onClick={() => void navigator.clipboard.writeText(actions.copy())}
      />
      {paste}
      <MenuItem icon={<CopyPlus />} {...command("duplicate")} />
      <ContextMenuSeparator />
      <MenuItem icon={<Paintbrush />} {...command("copyStyle")} />
      <MenuItem icon={<PaintRoller />} {...command("pasteStyle")} />
      <ContextMenuSeparator />
      <AnimateMenu figure={figure} step={step} selected={selected} onPick={actions.animate} />
      <AlignMenu />
      {others.length === 0 && <TableMenu object={only} actions={actions} />}
      {canJoin(selected) && (
        <MenuItem
          icon={<ArrowRight />}
          label={t("canvas.connect")}
          onClick={() => actions.add({ kind: ObjectKind.Arrow })}
        />
      )}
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
