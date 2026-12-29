import { cn } from "@/lib/utils";

type NoticeProps = { mistake: string | null; notice: string | null };

export function Notice({ mistake, notice }: NoticeProps) {
  const message = mistake ?? notice;
  return (
    <output className="pointer-events-none relative z-20 h-0">
      {message !== null && (
        <span
          key={message}
          className={cn(
            "absolute bottom-3 left-1/2 w-max max-w-[min(38rem,90%)] -translate-x-1/2 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md",
            mistake !== null &&
              "border-destructive/30 text-destructive transition-[visibility] delay-500 duration-0 group-has-[.cm-tooltip-autocomplete]/editor:invisible starting:invisible",
          )}
        >
          {message}
        </span>
      )}
    </output>
  );
}
