import { describe, expect, it } from "vitest";

import { type Presenting, PresentingInput, present, Screen, startPresenting } from "./presenting";

const { Next, Back, Escape } = PresentingInput;

const run = (state: Presenting, inputs: PresentingInput[]) => inputs.reduce(present, state);

describe("present", () => {
  it("steps forward to the end screen and closes after it, and back stops at the first step", () => {
    const start = startPresenting(2);
    expect(run(start, [Back]).position).toBe(0);
    expect(run(start, [Next]).position).toBe(1);
    expect(run(start, [Next, Next]).position).toBe(Screen.End);
    expect(run(start, [Next, Next, Back]).position).toBe(1);
    expect(run(start, [Next, Next, Next]).position).toBe(Screen.Closed);
  });

  it.each([
    { from: 2, opensOn: 2, back: 1, next: 3 },
    { from: 3, opensOn: 3, back: 2, next: Screen.End },
    { from: 9, opensOn: 3, back: 2, next: Screen.End },
  ])("starts at step $from of 0 to 3", ({ from, opensOn, back, next }) => {
    const start = startPresenting(4, from);
    expect(start.position).toBe(opensOn);
    expect(run(start, [Back]).position).toBe(back);
    expect(run(start, [Next]).position).toBe(next);
  });

  it("asks before Esc ends, and any other input only dismisses the question", () => {
    const asking = run(startPresenting(3), [Next, Escape]);
    expect(asking).toMatchObject({ position: 1, askingToExit: true });
    expect(present(asking, Next)).toMatchObject({ position: 1, askingToExit: false });
    expect(present(asking, Escape).position).toBe(Screen.Closed);
  });
});
