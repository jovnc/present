import { type Drawn, type ObjectKind, onCircle, type Point, type Shape } from "@present/figure";

import { Label } from "./label";
import { slicePath } from "./slice-path";

const GAP = 0.35;
const IN_SLICE = { reach: 0.62, width: 0.72, share: 0.85 };

type SliceProps = {
  shape: Extract<Shape, { kind: ObjectKind.Slice }>;
  look: Drawn["look"];
  center: Point;
};

export function Slice({ shape, look, center }: SliceProps) {
  const { radius, from, to } = shape;
  const { grown, text } = look;
  const reach = radius * grown;
  const pen = { fill: "currentColor", stroke: "var(--slide)", strokeWidth: GAP };
  const isWhole = to - from >= 1;
  const middle = onCircle(center, isWhole ? 0 : reach * IN_SLICE.reach, (from + to) / 2);
  const across = 2 * IN_SLICE.reach * Math.sin(Math.PI * Math.min(to - from, 0.5));
  return (
    <>
      <path d={slicePath(center, reach, from, to)} strokeLinejoin="round" {...pen} />
      <Label
        text={text}
        {...middle}
        width={radius * Math.min(across * IN_SLICE.share, IN_SLICE.width)}
        fill="var(--slide)"
        opacity={grown}
      />
    </>
  );
}
