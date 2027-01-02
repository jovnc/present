import type { Moment } from "@present/figure";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { playMoments } from "./play-moments";

let frames = new Map<number, FrameRequestCallback>();
let shown: { moment: Moment; isPlaying: boolean };

beforeEach(() => {
  let requests = 0;
  frames = new Map();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    frames.set(++requests, callback);
    return requests;
  });
  vi.stubGlobal("cancelAnimationFrame", (request: number) => frames.delete(request));
});
afterEach(() => vi.unstubAllGlobals());

const play = (from: Moment, lengths: readonly number[]) =>
  playMoments(from, lengths, (moment, isPlaying) => {
    shown = { moment, isPlaying };
  });

const drawAt = (...times: number[]) => {
  for (const time of times) {
    const due = [...frames.values()];
    frames.clear();
    for (const callback of due) callback(time);
  }
};

it("waits for the first frame, and a frozen one moves it on by a tenth of a second", () => {
  play({ step: 1, seconds: 0 }, [2]);
  drawAt(60_000);
  expect(shown).toEqual({ moment: { step: 1, seconds: 0 }, isPlaying: true });
  drawAt(60_050);
  expect(shown.moment.seconds).toBeCloseTo(0.05);
  drawAt(90_000);
  expect(shown.moment.seconds).toBeCloseTo(0.15);
});

it("rests between steps and finishes after the last", () => {
  play({ step: 0, seconds: 0.95 }, [1, 0.1]);
  drawAt(0, 100, 200, 300, 400, 500, 600);
  expect(shown.moment.step).toBe(0);
  drawAt(700);
  expect(shown).toEqual({ moment: { step: 1, seconds: 0 }, isPlaying: true });
  drawAt(800, 900);
  expect(shown).toEqual({ moment: { step: 1, seconds: Infinity }, isPlaying: false });
});

it("finishes a step with no animations at once, or as soon as its hold is over", () => {
  play({ step: 2, seconds: 0 }, [0]);
  expect(shown).toEqual({ moment: { step: 2, seconds: Infinity }, isPlaying: false });
  play({ step: 2, seconds: -0.1 }, [0]);
  drawAt(0);
  expect(shown).toEqual({ moment: { step: 2, seconds: -0.1 }, isPlaying: true });
  drawAt(100);
  expect(shown).toEqual({ moment: { step: 2, seconds: Infinity }, isPlaying: false });
});

it("shows nothing more once stopped, even in a later step", () => {
  const stop = play({ step: 0, seconds: 0.6 }, [0, 5]);
  expect(shown.moment.step).toBe(1);
  stop();
  drawAt(0, 100);
  expect(shown.moment).toEqual({ step: 1, seconds: 0 });
});
