import type { Box } from "@present/figure";

import { FAINT_PEN } from "./pen";

export function CellFrame({ box, isHeader }: { box: Box; isHeader: boolean }) {
  return (
    <rect
      x={box.x - box.width / 2}
      y={box.y - box.height / 2}
      width={box.width}
      height={box.height}
      fill="currentColor"
      fillOpacity={isHeader ? 0.1 : 0}
      stroke="currentColor"
      {...FAINT_PEN}
    />
  );
}
