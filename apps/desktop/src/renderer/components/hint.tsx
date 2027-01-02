import type { ComponentProps, ReactElement } from "react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type HintProps = {
  label: string;
  detail?: string;
  keys?: string | null;
  side?: ComponentProps<typeof TooltipContent>["side"];
  isFollowing?: boolean;
  className?: string;
  children: ReactElement;
};

export function Hint({ label, detail, keys, side, isFollowing = false, ...props }: HintProps) {
  return (
    <Tooltip trackCursorAxis={isFollowing ? "x" : "none"}>
      <TooltipTrigger render={props.children} />
      <TooltipContent side={side} className={props.className}>
        <span>
          {label}
          {detail && <span className="block opacity-70">{detail}</span>}
        </span>
        {keys && <kbd className="font-sans opacity-60">{keys}</kbd>}
      </TooltipContent>
    </Tooltip>
  );
}
