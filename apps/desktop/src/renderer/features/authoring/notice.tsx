export function Notice({ mistake }: { mistake: string | null }) {
  return (
    <output className="pointer-events-none relative z-20 h-0">
      {mistake !== null && (
        <span
          key={mistake}
          className="absolute bottom-3 left-1/2 w-max max-w-[min(38rem,90%)] -translate-x-1/2 rounded-lg border border-destructive/30 bg-popover px-3 py-1.5 text-sm text-destructive shadow-md transition-[visibility] delay-500 duration-0 group-has-[.cm-tooltip-autocomplete]/editor:invisible starting:invisible"
        >
          {mistake}
        </span>
      )}
    </output>
  );
}
