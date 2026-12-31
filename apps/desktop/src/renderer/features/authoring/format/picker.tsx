import { type ReactElement, type ReactNode, useState } from "react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Contents = (close: () => void) => ReactNode;

type PickerProps = { trigger: ReactElement; className?: string; children: Contents };

export function Picker({ trigger, className, children }: PickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger render={trigger} />
      <PopoverContent className={className}>
        <Opened contents={children} onClose={() => setIsOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

function Opened({ contents, onClose }: { contents: Contents; onClose: () => void }) {
  return contents(onClose);
}
