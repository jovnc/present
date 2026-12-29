import { useState } from "react";

const LEAVING = ["s", "w", "q"];

type WrittenFieldProps = {
  label: string;
  written: string;
  placeholder?: string;
  onWrite: (text: string) => void;
};

export function WrittenField({ label, written, onWrite, ...input }: WrittenFieldProps) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <label className="flex items-center gap-1.5 pl-1.5 text-xs text-muted-foreground">
      {label}
      <input
        value={typed ?? written}
        data-written={written}
        spellCheck={false}
        {...input}
        onChange={({ target }) => setTyped(target.value)}
        onBlur={({ target }) => {
          setTyped(null);
          if (target.value !== written) onWrite(target.value);
        }}
        onKeyDown={({ key, metaKey, ctrlKey, currentTarget }) => {
          if (key === "Escape") currentTarget.value = written;
          const isLeaving = (metaKey || ctrlKey) && LEAVING.includes(key.toLowerCase());
          if (key === "Enter" || key === "Escape" || isLeaving) currentTarget.blur();
        }}
        className="field-sizing-content h-7 max-w-52 min-w-10 rounded-md border border-input bg-background px-2 text-sm text-foreground tabular-nums outline-none focus:border-ring"
      />
    </label>
  );
}
