import { addObject, type Figure, type NewObject, onGrid, type Point } from "@present/figure";
import { type DragEvent, useState } from "react";

type Incoming = { at: Point; figure: Figure | null };

type IncomingOptions = {
  figure: Figure;
  step: number;
  carried: NewObject | null;
  isEnabled: boolean;
  pointOf: (event: DragEvent) => Point;
  onAdd: (made: NewObject, at: Point) => void;
};

export function useIncoming({ figure, step, carried, isEnabled, ...options }: IncomingOptions) {
  const { pointOf, onAdd } = options;
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const onDragOver = (event: DragEvent) => {
    if (!carried || !isEnabled) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    const at = onGrid(pointOf(event), 1);
    if (at.x === incoming?.at.x && at.y === incoming.at.y) return;
    const addition = addObject(figure, carried, step, at);
    setIncoming({ at, figure: addition?.figure ?? null });
  };

  const onDragLeave = ({ currentTarget, relatedTarget }: DragEvent) => {
    const isInside = relatedTarget instanceof Node && currentTarget.contains(relatedTarget);
    if (!isInside) setIncoming(null);
  };

  const onDrop = (event: DragEvent) => {
    if (!carried || !isEnabled) return;
    event.preventDefault();
    setIncoming(null);
    onAdd(carried, onGrid(pointOf(event), 1));
  };

  return { incoming, dropHandlers: { onDragOver, onDragLeave, onDrop } };
}
