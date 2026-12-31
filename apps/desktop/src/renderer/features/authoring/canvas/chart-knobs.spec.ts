import { frameAt, onCircle, runFigure } from "@present/figure";
import { expect, it } from "vitest";

import { edgeAt, knobsOf, valuesDragged } from "./chart-knobs";

const START = { step: 0, seconds: 0 };

function chartIn(source: string) {
  const result = runFigure(source, (text, size) => text.length * size);
  if (!result.ok) throw new Error(result.error.code);
  const frame = frameAt(result.figure, START);
  const [chart] = frame;
  if (!chart) throw new Error("There is no chart");
  return { chart, knobs: knobsOf(chart.object, frame) };
}

it.each([
  ["a bar", "Bars([5, 3], at=(50, 40), height=20)", 1, { x: 0, y: -4 }, [5, 4]],
  [
    "the tallest bar, past the top",
    "Bars([5, 3], at=(50, 40), height=20)",
    0,
    { x: 0, y: -4 },
    [6, 3],
  ],
  ["a bar, down to nothing", "Bars([5, 3], at=(50, 40), height=20)", 1, { x: 0, y: 30 }, [5, 0]],
  [
    "a bar of small numbers",
    "Bars([0.5, 0.3], at=(50, 40), height=20)",
    1,
    { x: 0, y: -4 },
    [0.5, 0.4],
  ],
  [
    "a point below zero",
    "Plot([0, 10, 5], at=(50, 28), height=20)",
    0,
    { x: 0, y: 4 },
    [-2, 10, 5],
  ],
  ["a slice's edge", "Pie([1, 1, 2], at=(50, 28), radius=10)", 0, { x: -10, y: 10 }, [2, 0, 2]],
])("drags %s", (_, source, index, by, values) => {
  const { chart, knobs } = chartIn(source);
  const knob = knobs[index];
  if (!knob) throw new Error("There is no knob");
  expect(valuesDragged(chart, index, { x: knob.x + by.x, y: knob.y + by.y })).toEqual(values);
});

it.each([
  ["past half a turn", [0.35, 0.6], [6, 4]],
  ["past a full turn", [0.35, 0.6, 0.85, 1.1], [10, 0]],
  ["round and back again", [0.35, 0.6, 0.85, 1.1, 0.85, 0.6], [6, 4]],
])("keeps hold of a slice's edge %s", (_, turns, values) => {
  const { chart } = chartIn("Pie([1, 9], at=(50, 28), radius=10)");
  const path = turns.map((turn) => onCircle(chart.look, 10, turn));
  const edge = path.reduce<number | undefined>((last, to) => edgeAt(chart, 0, to, last), undefined);
  expect(valuesDragged(chart, 0, path.at(-1) ?? chart.look, edge)).toEqual(values);
});
