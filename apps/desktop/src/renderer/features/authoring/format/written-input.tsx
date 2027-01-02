import { useState } from "react";

import { cn } from "@/lib/utils";

const LEAVING = ["s", "w", "q"];

type WrittenInputProps = {
  label: string;
  written: string;
  placeholder?: string;
  className?: string;
  onStep?: (by: 1 | -1) => void;
  onWrite: (text: string) => void;
};

export function WrittenInput({
  label,
  written,
  className,
  onStep,
  onWrite,
  ...input
}: WrittenInputProps) {
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <input
      value={typed ?? written}
      data-written={written}
      aria-label={label}
      spellCheck={false}
      {...input}
      onChange={({ target }) => setTyped(target.value)}
      onBlur={({ target }) => {
        setTyped(null);
        if (target.value !== written) onWrite(target.value);
      }}
      onKeyDown={(event) => {
        const { key, metaKey, ctrlKey, currentTarget } = event;
        if (key === "Escape") currentTarget.value = written;
        const isLeaving = (metaKey || ctrlKey) && LEAVING.includes(key.toLowerCase());
        if (key === "Enter" || key === "Escape" || isLeaving) currentTarget.blur();
        if (!onStep || (key !== "ArrowUp" && key !== "ArrowDown")) return;
        event.preventDefault();
        setTyped(null);
        onStep(key === "ArrowUp" ? 1 : -1);
      }}
      className={cn(
        "h-7 w-full min-w-0 rounded-md border border-transparent bg-field px-2 text-sm tabular-nums outline-none placeholder:text-muted-foreground focus:border-ring",
        className,
      )}
    />
  );
}
