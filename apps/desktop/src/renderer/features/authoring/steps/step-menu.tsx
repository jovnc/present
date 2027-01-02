import { Fragment } from "react";

import { MenuItem } from "@/components/menu-item";
import { ContextMenuContent, ContextMenuSeparator } from "@/components/ui/context-menu";

import type { StepActions } from "../model/hooks/use-step-actions";

export function StepMenu({ actions }: { actions: StepActions }) {
  return (
    <ContextMenuContent>
      {actions.map((group, index) => (
        <Fragment key={group[0]?.label}>
          {index > 0 && <ContextMenuSeparator />}
          {group.map((action) => (
            <MenuItem key={action.label} {...action} />
          ))}
        </Fragment>
      ))}
    </ContextMenuContent>
  );
}
