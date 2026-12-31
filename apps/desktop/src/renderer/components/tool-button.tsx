import type { ComponentProps } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Hint } from "./hint";

type ToolButtonProps = Omit<ComponentProps<typeof Button>, "aria-label" | "className"> &
  Pick<ComponentProps<typeof Hint>, "label" | "keys" | "side"> & { className?: string };

export function ToolButton({ label, keys, side, className, ...props }: ToolButtonProps) {
  return (
    <Hint label={label} keys={keys} side={side}>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        focusableWhenDisabled
        className={cn(
          "data-disabled:opacity-50 data-disabled:hover:bg-transparent data-disabled:active:translate-y-0",
          className,
        )}
        {...props}
      />
    </Hint>
  );
}
