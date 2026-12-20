import { useTranslations } from "use-intl";

import { cn } from "@/lib/utils";

export function EndScreen({ shown }: { shown: boolean }) {
  const t = useTranslations("Presenting");

  return (
    <div
      aria-hidden={!shown}
      className={cn(
        "[container-type:size] pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-center bg-black text-center text-white opacity-0 transition-opacity duration-300",
        shown && "opacity-100",
      )}
    >
      <div className="text-[6cqh] font-semibold tracking-[0.01em]">{t("end")}</div>
    </div>
  );
}
