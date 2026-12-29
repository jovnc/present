import { Search } from "lucide-react";
import type { Ref } from "react";

type SearchFieldProps = {
  ref?: Ref<HTMLInputElement>;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onEnter?: (field: HTMLInputElement) => void;
};

export function SearchField({ ref, label, value, onChange, onEnter }: SearchFieldProps) {
  return (
    <label className="flex h-8 items-center gap-2 rounded-lg border border-input bg-background px-2 text-muted-foreground focus-within:border-ring">
      <Search className="size-3.5 shrink-0" />
      <input
        ref={ref}
        type="search"
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={({ target }) => onChange(target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          onEnter?.(event.currentTarget);
        }}
        className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden"
      />
    </label>
  );
}
