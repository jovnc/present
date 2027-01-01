import { type Box, type Drawn, labelsOf, type ObjectKind, type Shape } from "@present/figure";

import { AxisLabel } from "./axis-label";

type BarProps = {
  shape: Extract<Shape, { kind: ObjectKind.Bar }>;
  look: Drawn["look"];
  box: Box;
};

export function Bar({ shape, look, box }: BarProps) {
  const { grown, text } = look;
  const height = box.height * grown;
  const foot = box.y + box.height / 2;
  return (
    <>
      <rect
        x={box.x - box.width / 2}
        y={foot - height}
        width={box.width}
        height={height}
        rx={0.4}
        fill="currentColor"
      />
      <AxisLabel
        text={text}
        among={labelsOf(shape.chart)}
        x={box.x}
        y={foot}
        pitch={shape.pitch}
        opacity={grown}
      />
    </>
  );
}
