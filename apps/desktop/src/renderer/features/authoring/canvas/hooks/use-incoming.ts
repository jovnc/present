import {
  addObject,
  type Figure,
  type NewObject,
  onGrid,
  onSlide,
  type Point,
} from "@present/figure";
import { type DragEvent, useState } from "react";

import type { ImageActions } from "../../model/hooks/use-image-actions";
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
  images: ImageActions;
};

export function useIncoming({ figure, step, carried, isEnabled, ...options }: IncomingOptions) {
  const { pointOf, onAdd, pages, images } = options;
  const [incoming, setIncoming] = useState<Incoming | null>(null);

  const onDragOver = (event: DragEvent) => {
    if (!isEnabled) return;
    if (!carried) {
      if (bringsSomething(event.dataTransfer)) event.preventDefault();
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
      const files = [...event.dataTransfer.files];
      const page = pageFrom(event.dataTransfer);
      if (!page && files.length === 0) return;
      event.preventDefault();
      if (page) pages.drop(page);
      else images.add(files, onGrid(onSlide(pointOf(event)), 1));
      return;
    }
    event.preventDefault();
    setIncoming(null);
    onAdd(carried, onGrid(pointOf(event), 1));
  };

  return { incoming, dropHandlers: { onDragOver, onDragLeave, onDrop } };
}

function bringsSomething({ items }: DataTransfer): boolean {
  return [...items].some(({ kind, type }) => kind === "file" || type === LINKS);
}

function pageFrom(transfer: DataTransfer): File | string | null {
  const files = [...transfer.files];
  const link = transfer.getData("URL");
  const isLink = files.length === 0 && /^https?:/i.test(link);
  return files.find(({ type }) => type === HTML) ?? (isLink ? link : null);
}
