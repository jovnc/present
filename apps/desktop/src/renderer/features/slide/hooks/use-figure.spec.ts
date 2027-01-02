// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { useFigure } from "./use-figure";

vi.mock(import("../measure-text"), () => ({ measureText: (text) => text.length }));

afterEach(cleanup);

const BROKEN = "Box(";

it("keeps the last figure that ran while the code is broken, until it runs again", () => {
  const { result } = renderHook(() => useFigure('Box("a")\n'));
  const words = () => result.current.figure.objects.map(({ initial }) => initial.text);

  act(() => {
    result.current.run('Box("b")\n');
    result.current.run(BROKEN);
  });
  expect(result.current.text).toBe(BROKEN);
  expect(result.current.error).not.toBeNull();
  expect(words()).toEqual(["b"]);

  act(() => void result.current.run('Box("c")\n'));
  expect(result.current.error).toBeNull();
  expect(words()).toEqual(["c"]);
});

it("shows an empty slide and the mistake when a figure opens broken", () => {
  const { result } = renderHook(() => useFigure(BROKEN));
  expect(result.current.figure.objects).toEqual([]);
  expect(result.current.error).not.toBeNull();
});
