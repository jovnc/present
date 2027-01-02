import { Search } from "lucide-react";
import type { Ref } from "react";

import { cn } from "@/lib/utils";

type SearchFieldProps = {
  ref?: Ref<HTMLInputElement>;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onArrowDown?: () => void;
  className?: string;
};

export function SearchField({ ref, label, value, onChange, ...props }: SearchFieldProps) {
  return (
    <label
      className={cn(
        "flex h-8 items-center gap-2 rounded-lg border border-transparent bg-field px-2 text-muted-foreground focus-within:border-ring",
        props.className,
      )}
    >
      <Search className="size-4 shrink-0" />
      <input
        ref={ref}
        type="search"
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={({ target }) => onChange(target.value)}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          const act = { Enter: props.onEnter, ArrowDown: props.onArrowDown }[event.key];
          if (!act && event.key !== "Enter") return;
          event.preventDefault();
          act?.();
        }}
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  );
}
