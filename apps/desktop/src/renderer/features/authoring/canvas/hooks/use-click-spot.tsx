import type { FigureObject, Point } from "@present/figure";
import { useEffect, useRef, useState } from "react";

type Clicked = { object?: FigureObject | undefined; at: Point; left: number; top: number };

const DOUBLE_CLICK_MS = 500;

// Opening the side panel moves the slide, so this keeps a double-click on the thing or spot first clicked.
export function useClickSpot() {
  const spot = useRef<HTMLDivElement>(null);
  const [clicked, setClicked] = useState<Clicked | null>(null);

  useEffect(() => {
    const forget = () => setClicked((latest) => (latest === clicked ? null : latest));
    const waiting = setTimeout(forget, DOUBLE_CLICK_MS);
    return () => clearTimeout(waiting);
  }, [clicked]);

  return {
    remember: setClicked,
    pointFor: (target: EventTarget, at: Point) =>
      clicked && target === spot.current ? clicked.at : at,
    clickSpot: clicked && (
      <div
        ref={spot}
        data-object={clicked.object?.id}
        className="fixed z-50 size-3 -translate-1/2"
        style={{ left: clicked.left, top: clicked.top }}
      />
    ),
  };
}
