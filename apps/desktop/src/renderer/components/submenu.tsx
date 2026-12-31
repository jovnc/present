import type { ReactNode } from "react";

import {
  ContextMenuContent,
  ContextMenuSub,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";

type SubmenuProps = { icon: ReactNode; label: string; children: ReactNode };

export function Submenu({ icon, label, children }: SubmenuProps) {
  return (
    <ContextMenuSub>
      <ContextMenuSubTrigger>
        {icon}
        {label}
      </ContextMenuSubTrigger>
      <ContextMenuContent>{children}</ContextMenuContent>
    </ContextMenuSub>
  );
}
