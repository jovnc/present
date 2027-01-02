// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { expect, it } from "vitest";

import { run } from "@/fixtures/run";

import { useTransport } from "./use-transport";

it("rests on the new last step when the one on screen is deleted, and goes back from there", () => {
  const { result, rerender } = renderHook(({ figure }) => useTransport(figure), {
    initialProps: { figure: run("step()\nstep()\nstep()\n") },
  });
  act(() => result.current.goToEnd());
  expect(result.current.moment.step).toBe(3);

  rerender({ figure: run("step()\n") });
  expect(result.current).toMatchObject({
    moment: { step: 1, seconds: Infinity },
    pageCue: { step: 1, from: null },
  });

  act(() => result.current.turn(-1));
  expect(result.current).toMatchObject({ moment: { step: 0 }, pageCue: { step: 0 } });
});
