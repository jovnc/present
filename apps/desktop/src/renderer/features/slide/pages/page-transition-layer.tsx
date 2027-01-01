import { type Ref, type RefObject, useImperativeHandle, useRef } from "react";

import { createPageTransition, type PageTransitionPlayer } from "./page-transition";

export function PageTransitionLayer({ ref }: { ref: Ref<PageTransitionPlayer> }) {
  const box = useRef<HTMLDivElement>(null);
  const earlier = useRef<HTMLDivElement>(null);
  const earlierPicture = useRef<HTMLImageElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const later = useRef<HTMLDivElement>(null);
  const laterPicture = useRef<HTMLImageElement>(null);
  const edge = useRef<HTMLDivElement>(null);
  const blank = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useImperativeHandle(
    ref,
    () =>
      createPageTransition({
        box: required(box),
        earlier: required(earlier),
        earlierPicture: required(earlierPicture),
        dim: required(dim),
        later: required(later),
        laterPicture: required(laterPicture),
        edge: required(edge),
        blank: required(blank),
        bar: required(bar),
      }),
    [],
  );

  return (
    <div
      ref={box}
      hidden
      data-testid="page-transition"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <div ref={earlier} className="absolute inset-0 bg-slide">
        <img ref={earlierPicture} alt="" className="size-full" />
      </div>
      <div ref={dim} className="absolute inset-0 bg-black" />
      <div ref={later} className="absolute inset-0">
        <img ref={laterPicture} alt="" className="size-full" />
        <div
          ref={edge}
          className="absolute inset-y-0 -left-12 w-12 bg-linear-to-r from-black/0 to-black/30"
        />
      </div>
      <div ref={blank} className="absolute inset-0 bg-white" />
      <div
        ref={bar}
        className="absolute inset-x-0 top-0 h-[max(2px,0.25vh)] origin-left bg-[#1a73e8]"
      />
    </div>
  );
}

function required<T>(ref: RefObject<T | null>): T {
  if (!ref.current) throw new Error("The page transition layer isn't mounted");
  return ref.current;
}
