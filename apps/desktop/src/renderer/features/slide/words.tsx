import {
  type Blend,
  CODE_LINE_HEIGHT,
  type Drawn,
  fitWords,
  LINE_HEIGHT,
  type Lines,
  ObjectKind,
  Side,
} from "@present/figure";

import { CODE_FONT, measureText, PIXELS_PER_UNIT, TEXT_FONT } from "./measure-text";
import { versionsOf } from "./versions";

const ANCHORS = { [Side.Left]: "start", [Side.Right]: "end" } as const;
const DIMMED = 0.3;

type WordsProps = {
  drawn: Drawn;
  x: number;
  y: number;
  align?: Side.Left | Side.Right | null;
  fill?: string;
};

export function Words({ drawn, x, y, align, fill = "currentColor" }: WordsProps) {
  const { look, blends, object } = drawn;
  const { shape } = object;
  const { lines = { from: null, to: look.lines, amount: 1 } } = blends;
  const isCode = shape.kind === ObjectKind.Code;
  return (
    <g
      transform={`translate(${x} ${y}) scale(${1 / PIXELS_PER_UNIT})`}
      fontFamily={isCode ? CODE_FONT : TEXT_FONT}
      fontWeight={"bold" in shape && shape.bold ? 600 : undefined}
      textAnchor={align ? ANCHORS[align] : "middle"}
      dominantBaseline="central"
      fill={fill}
      className="whitespace-pre"
    >
      {versionsOf(drawn).map(({ words, opacity }, index) => {
        const { rows, size } = fitWords(shape, words, measureText);
        const pixels = size * PIXELS_PER_UNIT;
        const rowHeight = pixels * (isCode ? CODE_LINE_HEIGHT : LINE_HEIGHT);
        return (
          <text key={index} opacity={opacity} fontSize={pixels}>
            {writtenSoFar(rows, look.drawn).map(({ shown, hidden }, row) => (
              <tspan
                key={row}
                x={0}
                y={(row - (rows.length - 1) / 2) * rowHeight}
                fillOpacity={emphasis(row + 1, lines)}
              >
                {shown}
                <tspan fillOpacity={0}>{hidden}</tspan>
              </tspan>
            ))}
          </text>
        );
      })}
    </g>
  );
}

function writtenSoFar(rows: readonly string[], drawn: number) {
  let left = Math.round(rows.join("\n").length * drawn);
  return rows.map((row) => {
    const shown = row.slice(0, Math.max(0, left));
    left -= row.length + 1;
    return { shown, hidden: row.slice(shown.length) };
  });
}

function emphasis(row: number, { from, to, amount }: Blend<Lines | null>): number {
  const strength = (lines: Lines | null) =>
    lines === null || (row >= lines.first && row <= lines.last) ? 1 : DIMMED;
  return strength(from) + (strength(to) - strength(from)) * amount;
}
