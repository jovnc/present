import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type ToolButtonProps = Omit<ComponentProps<typeof Button>, "aria-label"> & {
  label: string;
  keys?: string | null;
};

export function ToolButton({ label, keys, ...props }: ToolButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={label} {...props} />}
      />
      <TooltipContent>
        {label}
        {keys && <kbd className="font-sans opacity-60">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
