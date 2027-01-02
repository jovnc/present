import { ChevronDown, type LucideIcon } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef } from "react";

import { Hint } from "@/components/hint";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import { moveFocus } from "./move-focus";

type InsertButtonProps = {
  label: string;
  Icon: LucideIcon;
  isEnabled: boolean;
  isArmed: boolean;
  isOpen: boolean;
  isCarrying: boolean;
  isForm: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
};

export function InsertButton({ label, Icon, isEnabled, isForm, ...props }: InsertButtonProps) {
  const trigger = useRef<HTMLButtonElement>(null);
  const popup = useRef<HTMLDivElement>(null);
  const { isOpen } = props;

  // Base UI gives focus back later, which would end typing in a text that was just added.
  useLayoutEffect(() => {
    if (!isOpen && popup.current?.contains(document.activeElement)) trigger.current?.focus();
  }, [isOpen]);

  return (
    <Popover open={isOpen} onOpenChange={props.onOpenChange}>
      <Hint label={label} className="min-[66rem]:hidden">
        <PopoverTrigger
          ref={trigger}
          disabled={!isEnabled}
          render={
            <Button
              variant="ghost"
              size="sm"
              aria-label={label}
              aria-pressed={props.isArmed}
              className="px-2 aria-pressed:bg-select/15"
            />
          }
        >
          <Icon />
          <span className="hidden min-[66rem]:inline">{label}</span>
          {!isForm && <ChevronDown className="-mr-0.5 size-3 text-muted-foreground" />}
        </PopoverTrigger>
      </Hint>
      <PopoverContent
        ref={popup}
        align="start"
        sideOffset={12}
        aria-label={label}
        onKeyDown={isForm ? undefined : moveFocus}
        finalFocus={false}
        className={cn(props.isCarrying && "pointer-events-none opacity-0")}
      >
        {props.children}
      </PopoverContent>
    </Popover>
  );
}
