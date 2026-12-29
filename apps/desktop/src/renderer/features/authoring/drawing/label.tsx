import { fitLabel, LINE_HEIGHT } from "@present/figure";

import { measureText, PIXELS_PER_UNIT, TEXT_FONT } from "./measure-text";

type LabelProps = {
  text: string;
  among?: readonly string[];
  x: number;
  y: number;
  width: number;
  fill: string;
  opacity?: number;
};

export function Label({ text, among = [text], x, y, width, ...look }: LabelProps) {
  if (text === "") return null;
  const { rows, size } = fitLabel(text, among, width, measureText);
  const pixels = size * PIXELS_PER_UNIT;
  return (
    <text
      transform={`translate(${x} ${y}) scale(${1 / PIXELS_PER_UNIT})`}
      fontFamily={TEXT_FONT}
      fontSize={pixels}
      textAnchor="middle"
      dominantBaseline="central"
      {...look}
    >
      {rows.map((row, index) => (
        <tspan key={index} x={0} y={(index - (rows.length - 1) / 2) * pixels * LINE_HEIGHT}>
          {row}
        </tspan>
      ))}
    </text>
  );
}
