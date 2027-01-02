import type { Drawn } from "@present/figure";

import { IconMarks } from "./icon-marks";
import { versionsOf } from "./versions";

const GRID = 24;
const WEIGHT = 1.6;

export function IconDrawing({ drawn, size }: { drawn: Drawn; size: number }) {
  const { x, y } = drawn.own;
  return versionsOf(drawn).map(({ words, opacity }, index) => (
    <g
      key={index}
      opacity={opacity}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / GRID})`}
      fill="none"
      stroke="currentColor"
      strokeWidth={WEIGHT}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <IconMarks name={words} drawn={drawn.look.drawn} />
    </g>
  ));
}
