import type { Span } from "../syntax/tree";
import type { Change, Look, Shape } from "./shape";

export type Moment = { step: number; seconds: number };

export type Clip = Moment & {
  order: number;
  duration: number;
  source: Span;
  callers: Span[];
  change: Change;
};

export type Placement = Moment & {
  x: number;
  y: number;
  call: Span;
  lines: Span[];
  adjust: Adjust;
  against: FigureObject | null;
  asked: readonly unknown[];
};

export enum Adjust {
  At,
  Shift,
  Glide,
}

export type Settings = { call: Span; lines: Span[]; names: readonly string[] };

export type Making = Moment & { call: Span; lines: Span[] };

export class FigureObject {
  readonly clips: Clip[] = [];
  readonly placements: Placement[] = [];
  readonly settings: Settings[] = [];
  readonly parts: FigureObject[] = [];
  readonly initial: Look;

  constructor(
    readonly id: number,
    readonly shape: Shape,
    readonly look: Look,
    readonly made: Making,
  ) {
    this.initial = { ...look };
  }
}
