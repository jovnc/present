import { addObject, type Figure, type NewObject, onGrid, type Point } from "@present/figure";
import { type DragEvent, useState } from "react";

import type { PageActions } from "../../model/hooks/use-page-actions";

const HTML = "text/html";
const LINKS = "text/uri-list";

type Incoming = { at: Point; figure: Figure | null };

type IncomingOptions = {
  figure: Figure;
  step: number;
  carried: NewObject | null;
  isEnabled: boolean;
  pointOf: (event: DragEvent) => Point;
  onAdd: (made: NewObject, at: Point) => void;
  pages: PageActions;
};

export function useIncoming({ figure, step, carried, isEnabled, ...options }: IncomingOptions) {
  const { pointOf, onAdd, pages } = options;
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const onDragOver = (event: DragEvent) => {
    if (!isEnabled) return;
    if (!carried) {
      if (bringsPage(event.dataTransfer)) event.preventDefault();
      return;
    }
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
    if (!isEnabled) return;
    if (!carried) {
      const dropped = pageFrom(event.dataTransfer);
      if (!dropped) return;
      event.preventDefault();
      pages.drop(dropped);
      return;
    }
    event.preventDefault();
    setIncoming(null);
    onAdd(carried, onGrid(pointOf(event), 1));
  };

  return { incoming, dropHandlers: { onDragOver, onDragLeave, onDrop } };
}

function bringsPage({ items }: DataTransfer): boolean {
  return [...items].some(({ kind, type }) => type === (kind === "file" ? HTML : LINKS));
}

function pageFrom(transfer: DataTransfer): File | string | null {
  const file = [...transfer.files].find(({ type }) => type === HTML);
  const link = transfer.getData("URL");
  return file ?? (/^https?:/i.test(link) ? link : null);
}
