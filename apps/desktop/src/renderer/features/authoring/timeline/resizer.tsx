import { useRef } from "react";
import { useTranslations } from "use-intl";

type ResizerProps = { height: number; onResize: (height: number) => void };

const STEP = 24;

export function Resizer({ height, onResize }: ResizerProps) {
  const t = useTranslations("Authoring.timeline");
  const held = useRef<number | null>(null);
  return (
    <button
      type="button"
      aria-label={t("resize")}
      className="absolute inset-x-0 -top-1 z-40 h-2 cursor-ns-resize outline-none focus-visible:bg-ring/40"
      onPointerDown={({ currentTarget, pointerId, clientY }) => {
        held.current = clientY + height;
        currentTarget.setPointerCapture(pointerId);
      }}
      onPointerMove={({ clientY }) => {
        if (held.current !== null) onResize(held.current - clientY);
      }}
      onPointerUp={() => {
        held.current = null;
      }}
      onKeyDown={(event) => {
        if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
        event.preventDefault();
        onResize(height + (event.key === "ArrowUp" ? STEP : -STEP));
      }}
    />
  );
}
