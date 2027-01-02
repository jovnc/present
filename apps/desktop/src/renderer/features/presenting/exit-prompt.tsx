import { useTranslations } from "use-intl";

import { cn } from "@/lib/utils";

export function ExitPrompt({ shown }: { shown: boolean }) {
  const t = useTranslations("Presenting");

  return (
    <output
      className={cn(
        "pointer-events-none fixed bottom-6 left-1/2 z-30 -translate-x-1/2 rounded-[6px] bg-black/60 px-3.5 py-1.5 text-[0.875rem]/[1.4] whitespace-nowrap text-white opacity-0 transition-opacity duration-200",
        shown && "opacity-100",
      )}
    >
      {t("exitPrompt")}
    </output>
  );
}
