import { type Drawn, inOrder, SLIDE_HEIGHT, SLIDE_WIDTH } from "@present/figure";

import { colorOf } from "./colors";
import { Drawing } from "./drawing";

const PULSE_GROWTH = 0.08;

export function Slide({ frame }: { frame: readonly Drawn[] }) {
  return (
    <svg
      viewBox={`0 0 ${SLIDE_WIDTH} ${SLIDE_HEIGHT}`}
      textRendering="geometricPrecision"
      className="block w-full bg-slide select-none"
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
    </svg>
  );
}

function pulseTransform({ pulse, box: { x, y } }: Drawn): string | undefined {
  if (!pulse) return undefined;
  return `translate(${x} ${y}) scale(${1 + PULSE_GROWTH * pulse.strength}) translate(${-x} ${-y})`;
}
