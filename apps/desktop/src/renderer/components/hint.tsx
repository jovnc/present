import type { ComponentProps, ReactElement } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type HintProps = {
  label: string;
  detail?: string;
  keys?: string | null;
  side?: ComponentProps<typeof TooltipContent>["side"];
  isFollowing?: boolean;
  children: ReactElement;
};

export function Hint({ label, detail, keys, side, isFollowing = false, children }: HintProps) {
  return (
    <Tooltip trackCursorAxis={isFollowing ? "x" : "none"}>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>
        <span>
          {label}
          {detail && <span className="block opacity-70">{detail}</span>}
        </span>
        {keys && <kbd className="font-sans opacity-60">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
