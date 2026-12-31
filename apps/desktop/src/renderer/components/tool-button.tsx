import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type ToolButtonProps = Omit<ComponentProps<typeof Button>, "aria-label"> & {
  label: string;
  keys?: string | null;
  side?: ComponentProps<typeof TooltipContent>["side"];
};

export function ToolButton({ label, keys, side, ...props }: ToolButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={label} {...props} />}
      />
      <TooltipContent side={side}>
        {label}
        {keys && <kbd className="font-sans opacity-60">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
