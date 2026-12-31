import type { ReactNode } from "react";

import { Switch } from "@/components/ui/switch";

type RowProps = { label: string; keys?: string | null; children: ReactNode };

export function Row({ label, keys, children }: RowProps) {
  return (
    <div className="flex min-h-8 items-center justify-between gap-3 text-[0.8rem]">
      <span className="shrink-0">
        {label}
        {keys && <kbd className="ml-2 font-sans text-xs text-muted-foreground">{keys}</kbd>}
      </span>
      <div className="flex min-w-0 items-center gap-0.5">{children}</div>
    </div>
  );
}

type SwitchRowProps = Omit<RowProps, "children"> & {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
};

export function SwitchRow({ isOn, onChange, ...row }: SwitchRowProps) {
  return (
    <Row {...row}>
      <Switch aria-label={row.label} checked={isOn} onCheckedChange={onChange} />
    </Row>
  );
}
