import { addObject, blankFigure, type Box, type Drawn, frameAt, union } from "@present/figure";
import { type ComponentProps, useMemo } from "react";

import { cn } from "@/lib/utils";

import { measureText } from "../drawing/measure-text";
import { Slide } from "../drawing/slide";
import type { ElementName } from "./elements";
import { useElements } from "./use-elements";

const SHAPE = 4 / 3;
const NARROWEST = 19;
const AIR = 1.25;

type PreviewTileProps = Omit<ComponentProps<"button">, "children"> & {
  sample: ElementName;
  label: string;
};

export function PreviewTile({ sample, label, className, ...props }: PreviewTileProps) {
  const elementNamed = useElements();
  const frame = useMemo(() => {
    const blank = blankFigure(measureText);
    const figure = addObject(blank, elementNamed(sample), 0)?.figure ?? blank;
    return frameAt(figure, { step: 0, seconds: Infinity });
  }, [elementNamed, sample]);

  return (
    <button
      type="button"
      className={cn(
        "flex flex-col items-center gap-0.5 rounded-lg p-1 text-[11px] text-muted-foreground transition-opacity outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
        className,
      )}
      {...props}
    >
      <Slide aria-hidden frame={frame} area={areaOf(frame)} className="bg-transparent" />
      <span className="max-w-full truncate">{label}</span>
    </button>
  );
}

function areaOf(frame: readonly Drawn[]): Box {
  const { x, y, width, height } = union(frame.map(({ box }) => box));
  const across = Math.max(width, height * SHAPE, NARROWEST) * AIR;
  return { x, y, width: across, height: across / SHAPE };
}
