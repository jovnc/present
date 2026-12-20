import { PageEntranceType, type PageTransition, Side } from "@present/core";
import { type Ref, type RefObject, useImperativeHandle, useRef } from "react";

import { CAMERA_EASING } from "#shared/features/page.contract";

import { delay, nextPaint } from "./timing";

const SLIDE_MS = 700;
const DIM_OPACITY = 0.4;

export type PageChange = {
  cover: (picture: string) => Promise<void>;
  play: (transition: PageTransition, pictures: { earlier: string; later: string }) => Promise<void>;
  clear: () => void;
};

export function PageChangeLayer({ ref }: { ref: Ref<PageChange> }) {
  const box = useRef<HTMLDivElement>(null);
  const earlier = useRef<HTMLImageElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const later = useRef<HTMLDivElement>(null);
  const laterPicture = useRef<HTMLImageElement>(null);
  const edge = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => {
    const layer = {
      box: required(box),
      earlier: required(earlier),
      dim: required(dim),
      later: required(later),
      laterPicture: required(laterPicture),
      edge: required(edge),
    };
    let change = 0;
    let animations: Animation[] = [];

    const clear = () => {
      change++;
      for (const animation of animations) animation.cancel();
      animations = [];
      layer.box.hidden = true;
    };

    const cover = async (picture: string) => {
      clear();
      const id = change;
      layer.earlier.src = picture;
      await layer.earlier.decode().catch(() => undefined);
      if (id !== change) return;
      layer.later.hidden = true;
      layer.dim.hidden = true;
      layer.box.hidden = false;
      await nextPaint();
    };

    const play = async (
      { entrance, back }: PageTransition,
      pictures: { earlier: string; later: string },
    ) => {
      const id = ++change;
      layer.earlier.src = pictures.earlier;
      layer.laterPicture.src = pictures.later;
      await Promise.all(
        [layer.earlier, layer.laterPicture].map((picture) =>
          picture.decode().catch(() => undefined),
        ),
      );
      if (id !== change) return;

      const pushing = entrance.type === PageEntranceType.Push;
      const side = pushing && entrance.from === Side.Left ? -1 : 1;
      const options: KeyframeAnimationOptions = {
        duration: SLIDE_MS,
        easing: CAMERA_EASING,
        fill: "both",
        direction: back ? "reverse" : "normal",
      };
      animations = pushing
        ? [
            layer.earlier.animate(
              [{ transform: "translateX(0)" }, { transform: `translateX(${-side * 100}%)` }],
              options,
            ),
            layer.later.animate(
              [
                { transform: `translateX(calc(${side * 100}% - ${side}px))` },
                { transform: "none" },
              ],
              options,
            ),
          ]
        : [
            layer.dim.animate([{ opacity: 0 }, { opacity: DIM_OPACITY }], options),
            layer.later.animate(
              [{ transform: "translateX(100%)" }, { transform: "none" }],
              options,
            ),
          ];
      layer.dim.hidden = pushing;
      layer.edge.hidden = pushing;
      layer.later.hidden = false;
      layer.box.hidden = false;
      await delay(SLIDE_MS);
      if (id === change) clear();
    };

    return { cover, play, clear };
  }, []);

  return (
    <div
      ref={box}
      hidden
      data-testid="page-change"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <img ref={earlier} alt="" className="absolute inset-0 size-full" />
      <div ref={dim} className="absolute inset-0 bg-black" />
      <div ref={later} className="absolute inset-0">
        <img ref={laterPicture} alt="" className="size-full" />
        <div
          ref={edge}
          className="absolute inset-y-0 -left-12 w-12 bg-linear-to-r from-black/0 to-black/30"
        />
      </div>
    </div>
  );
}

function required<T>(ref: RefObject<T | null>): T {
  if (!ref.current) throw new Error("The page change layer isn't mounted");
  return ref.current;
}
