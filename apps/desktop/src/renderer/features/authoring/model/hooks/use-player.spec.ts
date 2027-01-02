// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { run } from "@/fixtures/run";

import { usePlayer } from "./use-player";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const withPage = (address: string) => ({ figure: run(`WebPage("${address}")\n`) });

const wait = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

it("never loads a half-typed address, even when its pause ends as the next letter lands", () => {
  const { result, rerender } = renderHook(({ figure }) => usePlayer(figure), {
    initialProps: withPage("a.html"),
  });
  const shown = () => {
    const { frames, cue } = result.current.page;
    return frames[cue.step]?.page;
  };

  rerender(withPage("b"));
  wait(499);
  rerender(withPage("b.h"));
  wait(499);
  expect(shown()).toBe("a.html");

  act(() => {
    vi.advanceTimersByTime(1);
    rerender(withPage("b.html"));
  });
  expect(shown()).toBe("a.html");

  wait(500);
  expect(shown()).toBe("b.html");
});
