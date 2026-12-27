export enum PageEntranceType {
  Slide = "slide",
  Push = "push",
  Load = "load",
}

export enum Side {
  Left = "left",
  Right = "right",
}

export type PageEntrance =
  | { type: PageEntranceType.Slide }
  | { type: PageEntranceType.Load }
  | { type: PageEntranceType.Push; from: Side };

export type PageMove = { to: string; entrance: PageEntrance };

export const SLIDE: PageEntrance = { type: PageEntranceType.Slide };
