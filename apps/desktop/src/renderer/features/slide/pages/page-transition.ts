import { type PageEntrance, PageEntranceType, Side } from "@present/core";
import { CAMERA_EASING } from "@shared/features/presenting/constants";

import { delay, nextPaint } from "./timing";

export const SLIDE_MS = 700;
const DIM_OPACITY = 0.4;
export const LOAD_BAR_MS = 800;
export const REVEAL_MS = 200;
const PUSH_DIRECTION: Record<Side, 1 | -1> = { [Side.Left]: -1, [Side.Right]: 1 };

type PageTransitionLayers = {
  box: HTMLElement;
  earlier: HTMLElement;
  earlierPicture: HTMLImageElement;
  dim: HTMLElement;
  later: HTMLElement;
  laterPicture: HTMLImageElement;
  edge: HTMLElement;
  blank: HTMLElement;
  bar: HTMLElement;
};

export type PictureEntrance = Exclude<PageEntrance, { type: PageEntranceType.Load }>;

type PictureTransition = {
  entrance: PictureEntrance;
  back: boolean;
  earlier: string | null;
  later: string;
};

export type PageTransitionPlayer = ReturnType<typeof createPageTransition>;

export function createPageTransition(layers: PageTransitionLayers) {
  const { box, earlier, earlierPicture, dim, later, laterPicture, edge, blank, bar } = layers;
  let animations: Animation[] = [];

  const clear = () => {
    for (const animation of animations) animation.cancel();
    animations = [];
    box.hidden = true;
  };

  const show = (...shown: HTMLElement[]) => {
    for (const part of [earlier, dim, later, blank, bar]) part.hidden = !shown.includes(part);
    box.hidden = false;
  };

  const slide = (options: KeyframeAnimationOptions) => {
    animations = [
      dim.animate([{ opacity: 0 }, { opacity: DIM_OPACITY }], options),
      later.animate([{ transform: "translateX(100%)" }, { transform: "none" }], options),
    ];
    edge.hidden = false;
    show(earlier, dim, later);
  };

  const push = (from: Side, options: KeyframeAnimationOptions) => {
    const direction = PUSH_DIRECTION[from];
    animations = [
      earlier.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${-direction * 100}%)` }],
        options,
      ),
      later.animate(
        [
          { transform: `translateX(calc(${direction * 100}% - ${direction}px))` },
          { transform: "none" },
        ],
        options,
      ),
    ];
    edge.hidden = true;
    show(earlier, later);
  };

  const cover = async (picture: string | null, signal: AbortSignal) => {
    clear();
    await decode(earlierPicture, picture);
    if (signal.aborted) return;
    show(earlier);
    await nextPaint();
  };

  const play = async (transition: PictureTransition, signal: AbortSignal) => {
    await Promise.all([
      decode(earlierPicture, transition.earlier),
      decode(laterPicture, transition.later),
    ]);
    if (signal.aborted) return;
    const options: KeyframeAnimationOptions = {
      duration: SLIDE_MS,
      easing: CAMERA_EASING,
      fill: "both",
      direction: transition.back ? "reverse" : "normal",
    };
    switch (transition.entrance.type) {
      case PageEntranceType.Slide:
        slide(options);
        break;
      case PageEntranceType.Push:
        push(transition.entrance.from, options);
        break;
    }
    await delay(SLIDE_MS);
    if (!signal.aborted) clear();
  };

  const load = async () => {
    clear();
    show(blank, bar);
    animations = [
      bar.animate(
        [
          { transform: "scaleX(0)", easing: "ease-out" },
          { transform: "scaleX(0.72)", offset: 0.55, easing: "linear" },
          { transform: "scaleX(0.78)", offset: 0.85, easing: "ease-in" },
          { transform: "scaleX(1)" },
        ],
        { duration: LOAD_BAR_MS, fill: "both" },
      ),
    ];
    await delay(LOAD_BAR_MS);
  };

  const reveal = async (signal: AbortSignal) => {
    const options: KeyframeAnimationOptions = {
      duration: REVEAL_MS,
      easing: "ease-out",
      fill: "both",
    };
    animations.push(
      blank.animate([{ opacity: 1 }, { opacity: 0 }], options),
      bar.animate([{ opacity: 1 }, { opacity: 0 }], options),
    );
    await delay(REVEAL_MS);
    if (!signal.aborted) clear();
  };

  return { cover, play, load, reveal, clear };
}

async function decode(image: HTMLImageElement, src: string | null) {
  image.hidden = src === null;
  if (src === null) return;
  image.src = src;
  await image.decode().catch(() => undefined);
}
