import type { ReactNode } from "react";

import { ContextMenuItem, ContextMenuShortcut } from "@/components/ui/context-menu";

type MenuItemProps = {
  icon: ReactNode;
  label: string;
  keys?: string | null;
  disabled?: boolean;
  onClick: (() => unknown) | undefined;
};

export function MenuItem({ icon, label, keys, ...item }: MenuItemProps) {
  return (
    <ContextMenuItem {...item}>
      {icon}
      {label}
      {keys && <ContextMenuShortcut>{keys}</ContextMenuShortcut>}
    </ContextMenuItem>
  );
}
