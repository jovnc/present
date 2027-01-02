import { MousePointerClick } from "lucide-react";

export function PickHint({ children }: { children: string }) {
  return (
    <div className="flex flex-col items-center gap-3 px-8 py-12 text-center text-sm text-muted-foreground">
      <MousePointerClick className="size-5" />
      <p className="text-balance">{children}</p>
    </div>
  );
}
