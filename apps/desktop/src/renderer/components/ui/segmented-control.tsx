import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";

import { cn } from "@/lib/utils";

function SegmentedControl<Value extends string>({ className, ...props }: RadioGroup.Props<Value>) {
  return (
    <RadioGroup
      data-slot="segmented-control"
      className={cn("flex rounded-lg bg-foreground/8 p-0.5", className)}
      {...props}
    />
  );
}

function Segment<Value extends string>({ className, ...props }: Radio.Root.Props<Value>) {
  return (
    <Radio.Root
      data-slot="segment"
      className={cn(
        "flex h-7 cursor-default items-center gap-1.5 rounded-md px-2.5 text-[0.8rem] text-muted-foreground outline-none select-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-checked:bg-background data-checked:text-foreground data-checked:shadow-xs dark:data-checked:bg-foreground/15 [&_svg]:size-3.5",
        className,
      )}
      {...props}
    />
  );
}

export { Segment, SegmentedControl };
