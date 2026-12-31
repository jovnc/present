import type { Box } from "@present/figure";
import { Fragment } from "react";

import { AxisLabel } from "./axis-label";
import { FAINT_PEN, penAt, STROKE } from "./pen";
import { plotPoints, type PlotShape } from "./plot-points";

const DOT = 0.65;

type PlotProps = { shape: PlotShape; box: Box; drawn: number };

export function Plot({ shape, box, drawn }: PlotProps) {
  const { values, height, labels } = shape;
  const [left, top] = [box.x - box.width / 2, box.y - box.height / 2];
  const points = plotPoints(shape, box);
  const shown = points.filter((_, index) => index / (values.length - 1) <= drawn);
  return (
    <>
      <path
        d={`M ${left} ${top} v ${height} h ${box.width}`}
        fill="none"
        stroke="var(--slide-gray)"
        {...FAINT_PEN}
      />
      <polyline
        points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
        fill="none"
        stroke="currentColor"
        strokeWidth={STROKE * 1.25}
        strokeLinejoin="round"
        {...penAt(drawn)}
      />
      {shown.map(({ x, y }, index) => (
        <Fragment key={x}>
          <circle cx={x} cy={y} r={DOT} fill="currentColor" />
          <AxisLabel
            text={labels[index] ?? ""}
            among={labels}
            x={x}
            y={top + height}
            pitch={box.width / (values.length - 1)}
          />
        </Fragment>
      ))}
    </>
  );
}
