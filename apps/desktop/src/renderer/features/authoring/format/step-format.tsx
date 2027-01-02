import { Button } from "@/components/ui/button";

import type { StepActions } from "../model/hooks/use-step-actions";

export function StepFormat({ actions }: { actions: StepActions }) {
  return actions.map((group) => (
    <div key={group[0]?.label} className="border-t px-1.5 py-1.5">
      {group.map(({ icon, label, ...button }) => (
        <Button
          key={label}
          variant="ghost"
          size="sm"
          className="w-full justify-start gap-2 font-normal"
          {...button}
        >
          {icon}
          {label}
        </Button>
      ))}
    </div>
  ));
}
