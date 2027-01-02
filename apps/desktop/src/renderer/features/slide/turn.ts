import { type Drawn, rotationOf } from "@present/figure";

export function turnOf({ object, own }: Drawn): string | undefined {
  const rotation = rotationOf(object.shape);
  return rotation === 0 ? undefined : `rotate(${rotation} ${own.x} ${own.y})`;
}
