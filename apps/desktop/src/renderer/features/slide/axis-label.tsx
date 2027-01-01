import { LABEL_HEIGHT } from "@present/figure";

import { Label } from "./label";

const LABEL_SHARE = 0.94;

type AxisLabelProps = {
  text: string;
  among: readonly string[];
  x: number;
  y: number;
  pitch: number;
  opacity?: number;
};

export function AxisLabel({ y, pitch, ...label }: AxisLabelProps) {
  return (
    <Label
      y={y + LABEL_HEIGHT / 2}
      width={pitch * LABEL_SHARE}
      fill="var(--slide-ink)"
      {...label}
    />
  );
}
