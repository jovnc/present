// @vitest-environment jsdom
import { type Figure, pagesIn, playsOf } from "@present/figure";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { run } from "@/fixtures/run";

import { Target, useSelection } from "./use-selection";

afterEach(cleanup);

const selecting = (figure: Figure) =>
  renderHook(({ now }) => useSelection(now, 0), { initialProps: { now: figure } });

it("clears the selection when deleting a box would select its neighbour", () => {
  const figure = run('Box("a")\nBox("b")\nBox("c")\n');
  const { result, rerender } = selecting(figure);
  act(() => result.current.select(figure.objects.slice(1, 2)));
  expect(result.current.selected.map(({ initial }) => initial.text)).toEqual(["b"]);

  rerender({ now: run('Box("b")\nBox("c")\n') });
  expect(result.current.selected).toEqual([]);
});

it("keeps the updated box selected after its text changes", () => {
  const figure = run('Box("a")\nBox("b")\n');
  const { result, rerender } = selecting(figure);
  act(() => result.current.select(figure.objects.slice(1)));

  rerender({ now: run('Box("a")\nBox("new")\n') });
  expect(result.current.selected.map(({ initial }) => initial.text)).toEqual(["new"]);
});

it("clears the selected animation when the code removes it", () => {
  const figure = run("box = Box()\nbox.fade_in()\n");
  const [play] = playsOf(figure);
  const { result, rerender } = selecting(figure);
  act(() => {
    if (play) result.current.pickPlay(play);
  });
  expect(result.current.play).not.toBeNull();

  rerender({ now: run("box = Box()\n") });
  expect(result.current.play).toBeNull();
});

it("leaves a restored page unselected after undo", () => {
  const figure = run('WebPage("a.html")\n');
  const [page] = pagesIn(figure);
  const { result, rerender } = selecting(figure);
  act(() => {
    if (page) result.current.pickPage(page);
  });
  expect(result.current.page?.page.name).toBe("a.html");

  rerender({ now: run("Box()\n") });
  expect(result.current).toMatchObject({ target: Target.Things, page: null });
  rerender({ now: figure });
  expect(result.current).toMatchObject({ target: Target.Things, page: null });
});
