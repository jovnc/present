import type { Label } from "@present/figure";

const SIZE = 2;
const HEIGHT = 3;
const LETTER = 1.2;

export function ChartNumbers({ numbers }: { numbers: readonly Label[] }) {
  return (
    <g pointerEvents="none" textAnchor="middle" fontSize={SIZE}>
      {numbers.map(({ x, y, text }, index) => {
        const width = (text.length + 1) * LETTER;
        return (
          <g key={index} transform={`translate(${x} ${y})`}>
            <rect
              x={-width / 2}
              y={-HEIGHT / 2}
              width={width}
              height={HEIGHT}
              rx={0.8}
              fill="var(--select)"
            />
            <text y={SIZE * 0.36} fill="white" className="font-medium tabular-nums">
              {text}
            </text>
          </g>
        );
      })}
    </g>
  );
}
