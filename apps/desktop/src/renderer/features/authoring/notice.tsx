import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type NoticeAction = { label: string; onClick: () => void };

export type NoticeContent = { text: string; action?: NoticeAction | undefined };

type NoticeProps = { mistake: string | null; notice: NoticeContent | null };

export function Notice({ mistake, notice }: NoticeProps) {
  const message = mistake ?? notice?.text;
  const action = mistake === null ? notice?.action : undefined;
  return (
    <output className="pointer-events-none relative z-20 h-0">
      {message !== undefined && (
        <span
          key={message}
          className={cn(
            "absolute bottom-3 left-1/2 flex w-max max-w-[min(38rem,90%)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md",
            mistake !== null &&
              "border-destructive/30 text-destructive transition-[visibility] delay-500 duration-0 group-has-[.cm-tooltip-autocomplete]/editor:invisible starting:invisible",
          )}
        >
          {message}
          {action && (
            <Button
              variant="outline"
              size="sm"
              className="pointer-events-auto -mr-1.5"
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
        </span>
      )}
    </output>
  );
}
