import type { Box } from "@present/figure";

import { useImage } from "./hooks/use-images";
import { Label } from "./label";
import { STROKE } from "./pen";

const LABEL_SHARE = 0.9;

export function ImageDrawing({ name, box }: { name: string; box: Box }) {
  const image = useImage(name);
  if (image === undefined) return null;
  const { x, y, width, height } = box;
  const place = { x: x - width / 2, y: y - height / 2, width, height };
  if (image instanceof HTMLImageElement) return <image href={image.src} {...place} />;
  return (
    <>
      <rect
        {...place}
        rx={1}
        fill="var(--slide-gray)"
        fillOpacity={0.08}
        stroke="var(--slide-gray)"
        strokeWidth={STROKE / 2}
        strokeDasharray="1.2 0.8"
      />
      <Label
        text={name.split("/").at(-1) ?? name}
        x={x}
        y={y}
        width={width * LABEL_SHARE}
        fill="var(--slide-gray)"
      />
    </>
  );
}
