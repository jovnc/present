import { capsOf } from "@/features/commands/keys";

export function KeyCaps({ keys }: { keys: string }) {
  return (
    <span className="flex gap-1">
      {capsOf(keys).map((cap) => (
        <kbd
          key={cap}
          className="grid h-5.5 min-w-5.5 place-items-center rounded-[5px] border border-b-2 bg-background px-1.5 font-sans text-xs text-foreground dark:border-white/15 dark:bg-white/8"
        >
          {cap}
        </kbd>
      ))}
    </span>
  );
}
