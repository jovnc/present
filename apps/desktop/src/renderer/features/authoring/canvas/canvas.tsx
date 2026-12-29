import {
  addObject,
  type Figure,
  frameAt,
  type Moment,
  type NewObject,
  type Point,
  SLIDE_WIDTH,
} from "@present/figure";
import { type DragEvent, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { cn } from "@/lib/utils";

import { Slide } from "../drawing/slide";

type CanvasProps = {
  figure: Figure;
  moment: Moment;
  isEnabled: boolean;
  carried: NewObject | null;
  onAdd: (made: NewObject, at: Point) => void;
};

type Incoming = { at: Point; figure: Figure | null };

export function Canvas({ figure, moment, isEnabled, carried, onAdd }: CanvasProps) {
  const t = useTranslations("Authoring");
  const slide = useRef<HTMLDivElement>(null);
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const pointOf = ({ clientX, clientY }: DragEvent): Point => {
    const { left, top, width } = slide.current!.getBoundingClientRect();
    const scale = SLIDE_WIDTH / width;
    return { x: Math.round((clientX - left) * scale), y: Math.round((clientY - top) * scale) };
  };

  return (
    <div
      role="presentation"
      className="relative min-h-0 flex-1 overflow-clip bg-canvas p-6"
      onDragOver={(event) => {
        if (!carried || !isEnabled) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        const at = pointOf(event);
        if (at.x === incoming?.at.x && at.y === incoming.at.y) return;
        const addition = addObject(figure, carried, moment.step, at);
        setIncoming({ at, figure: addition?.figure ?? null });
      }}
      onDragLeave={({ currentTarget, relatedTarget }) => {
        const isInside = relatedTarget instanceof Node && currentTarget.contains(relatedTarget);
        if (!isInside) setIncoming(null);
      }}
      onDrop={(event) => {
        if (!carried || !isEnabled) return;
        event.preventDefault();
        setIncoming(null);
        onAdd(carried, pointOf(event));
      }}
    >
      <div className="[container-type:size] grid size-full place-items-center">
        <div ref={slide} className="relative w-[min(100cqw,calc(100cqh*16/9))]">
          <div
            className={cn(
              "overflow-hidden rounded-md shadow-md ring-1 ring-foreground/10 transition-opacity",
              !isEnabled &&
                "opacity-50 delay-500 group-has-[.cm-tooltip-autocomplete]/editor:opacity-100",
            )}
          >
            <Slide frame={frameAt(incoming?.figure ?? figure, moment)} />
          </div>
          {isEnabled && figure.objects.length === 0 && !incoming && (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-muted-foreground">
              {t("canvas.empty")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
