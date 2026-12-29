import { type Box, type Drawn, inOrder, SLIDE_BOX } from "@present/figure";
import type { SVGProps } from "react";

import { cn } from "@/lib/utils";

import { colorOf } from "./colors";
import { Drawing } from "./drawing";

const PULSE_GROWTH = 0.08;

type SlideProps = SVGProps<SVGSVGElement> & { frame: readonly Drawn[]; area?: Box };

export function Slide({ frame, area = SLIDE_BOX, className, children, ...props }: SlideProps) {
  const { x, y, width, height } = area;
  return (
    <svg
      viewBox={`${x - width / 2} ${y - height / 2} ${width} ${height}`}
      textRendering="geometricPrecision"
      className={cn("block w-full bg-slide select-none", className)}
      {...props}
    >
      {inOrder(frame).map(
        (drawn) =>
          drawn.visible && (
            <g
              key={drawn.object.id}
              opacity={drawn.look.opacity}
              color={colorOf(drawn)}
              transform={pulseTransform(drawn)}
            >
              <Drawing drawn={drawn} frame={frame} />
            </g>
          ),
      )}
      {children}
    </svg>
  );
}

function pulseTransform({ pulse, box: { x, y } }: Drawn): string | undefined {
  if (!pulse) return undefined;
  return `translate(${x} ${y}) scale(${1 + PULSE_GROWTH * pulse.strength}) translate(${-x} ${-y})`;
}
