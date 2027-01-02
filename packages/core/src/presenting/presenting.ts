export enum Screen {
  End = "end",
  Closed = "closed",
}

export type Position = number | Screen;

export type Presenting = { stepCount: number; position: Position; askingToExit: boolean };

export enum PresentingInput {
  Next = "next",
  Back = "back",
  Escape = "escape",
}

export function startPresenting(stepCount: number, from = 0): Presenting & { position: number } {
  return { stepCount, position: Math.min(from, stepCount - 1), askingToExit: false };
}

export function present(state: Presenting, input: PresentingInput): Presenting {
  if (state.position === Screen.Closed) return state;
  if (state.askingToExit) {
    return input === PresentingInput.Escape
      ? { ...state, position: Screen.Closed, askingToExit: false }
      : { ...state, askingToExit: false };
  }
  return MOVES[input](state);
}

const MOVES: Record<PresentingInput, (state: Presenting) => Presenting> = {
  [PresentingInput.Escape]: (state) => ({ ...state, askingToExit: true }),
  [PresentingInput.Next]: (state) => ({ ...state, position: nextPosition(state) }),
  [PresentingInput.Back]: (state) => ({ ...state, position: previousPosition(state) }),
};

function nextPosition({ stepCount, position }: Presenting): Position {
  if (position === Screen.End) return Screen.Closed;
  if (position === Screen.Closed) return position;
  return position + 1 < stepCount ? position + 1 : Screen.End;
}

function previousPosition({ stepCount, position }: Presenting): Position {
  if (position === Screen.End) return stepCount - 1;
  if (position === Screen.Closed) return position;
  return Math.max(0, position - 1);
}

export function frameIndex(position: Position, frameCount: number): number {
  return typeof position === "number" ? position : frameCount - 1;
}
