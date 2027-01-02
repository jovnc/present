import { Button } from "@/components/ui/button";

import type { StepActions } from "../model/hooks/use-step-actions";

export function StepFormat({ actions }: { actions: StepActions }) {
  return (
    <div className="flex flex-col gap-2 px-2 pb-3">
      {actions.map((group) => (
        <div key={group[0]?.label}>
          {group.map(({ icon, label, ...button }) => (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              className="w-full justify-start gap-2 px-2 font-normal"
              {...button}
            >
              {icon}
              {label}
            </Button>
          ))}
        </div>
      ))}
    </div>
  );
}
