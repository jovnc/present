import type { Change, Look, Shape } from "./shape";

export type Moment = { step: number; seconds: number };

export type Clip = Moment & { duration: number; change: Change };

export class FigureObject {
  readonly clips: Clip[] = [];
  readonly parts: FigureObject[] = [];
  readonly initial: Look;

  constructor(
    readonly id: number,
    readonly shape: Shape,
    readonly look: Look,
    readonly made: Moment,
  ) {
    this.initial = { ...look };
  }
}
