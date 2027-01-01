import type { Drawn } from "../../../animation/frame";
import { wholeOf } from "../../../language/moving";
import { onCircle } from "../../../objects/boxes";
import type { FigureObject } from "../../../objects/object";
import { plotPoints, plotScale } from "../../../objects/plot-points";
import { ObjectKind } from "../../../objects/shape";
import type { Point } from "../../../objects/slide";
import { valuesOf } from "../../program/write";

export type ChartKnob = Point & { index: number };

export type Label = Point & { text: string };

const FEWEST_STEPS = 5;
const MOST_STEPS = 20;
const SMALLEST = 1e-3;
const ABOVE = 2.5;
const NUMBER_SHARE = 0.6;

export function knobsOf(object: FigureObject, frame: readonly Drawn[]): ChartKnob[] {
  const chart = frame[wholeOf(object).id];
  if (!chart) return [];
  const { look, box } = chart;
  const { shape } = chart.object;
  const parts = partsOf(chart.object);
  const own = parts.indexOf(object);
  if (shape.kind === ObjectKind.Plot) {
    return plotPoints(shape, box).map((point, index) => ({ ...point, index }));
  }
  if (shape.kind === ObjectKind.Bars) {
    return parts
      .flatMap(({ id }, index) => {
        const bar = frame[id]?.box;
        return bar ? { x: bar.x, y: bar.y - bar.height / 2, index } : [];
      })
      .filter(({ index }) => own < 0 || index === own);
  }
  if (shape.kind !== ObjectKind.Pie) return [];
  return parts
    .slice(0, -1)
    .flatMap((part, index) =>
      part.shape.kind === ObjectKind.Slice
        ? { ...onCircle(look, shape.radius, part.shape.to), index }
        : [],
    )
    .filter(({ index }) => own < 0 || index === own || index === own - 1);
}

export function edgeAt(
  { object, look }: Drawn,
  index: number,
  to: Point,
  last = shareBefore(valuesOf(object) ?? [], index + 1),
): number {
  const turn = Math.atan2(to.x - look.x, look.y - to.y) / (2 * Math.PI);
  return turn + Math.round(last - turn);
}

export function valuesDragged(
  chart: Drawn,
  index: number,
  to: Point,
  edge = edgeAt(chart, index, to),
): number[] {
  const { object, look, box } = chart;
  const { shape } = object;
  const values = valuesOf(object) ?? [];
  const [value = 0, next = 0] = values.slice(index);
  if (shape.kind === ObjectKind.Pie) {
    const total = sumOf(values) || 1;
    const both = value + next;
    const dragged = tidy((edge - shareBefore(values, index)) * total, total);
    const first = Math.min(both, Math.max(0, dragged));
    return values.with(index, first).with(index + 1, tidy(both - first, SMALLEST));
  }
  if (shape.kind === ObjectKind.Plot) {
    const { lowest, range } = plotScale(shape);
    const foot = box.y - box.height / 2 + shape.height;
    return values.with(index, tidy(lowest + ((foot - to.y) / shape.height) * range, range));
  }
  if (shape.kind !== ObjectKind.Bars) return values;
  const tallest = Math.max(...values) || 1;
  return values.with(index, Math.max(0, tidy(((look.y - to.y) / shape.height) * tallest, tallest)));
}

export function rowAt(object: FigureObject, frame: readonly Drawn[], at: Point): number | null {
  const chart = wholeOf(object);
  if (!valuesOf(chart)) return null;
  if (object !== chart) return partsOf(chart).indexOf(object);
  const away = knobsOf(chart, frame).map(({ x }) => Math.abs(x - at.x));
  return away.indexOf(Math.min(...away));
}

export function numbersAt(chart: FigureObject, index: number, frame: readonly Drawn[]): Label[] {
  const values = valuesOf(chart) ?? [];
  const drawn = frame[chart.id];
  if (chart.shape.kind !== ObjectKind.Pie) {
    return knobsOf(chart, frame)
      .filter((knob) => knob.index === index)
      .map(({ x, y }) => ({ x, y: y - ABOVE, text: String(values[index]) }));
  }
  const { radius } = chart.shape;
  return partsOf(chart)
    .slice(index, index + 2)
    .flatMap(({ shape }, offset) =>
      drawn && shape.kind === ObjectKind.Slice
        ? {
            ...onCircle(drawn.look, radius * NUMBER_SHARE, (shape.from + shape.to) / 2),
            text: String(values[index + offset]),
          }
        : [],
    );
}

export function partsOf({ parts }: FigureObject): FigureObject[] {
  return parts.toSorted((one, other) => one.id - other.id);
}

function shareBefore(values: readonly number[], index: number): number {
  return sumOf(values.slice(0, index)) / (sumOf(values) || 1);
}

function sumOf(values: readonly number[]): number {
  return values.reduce((sum, each) => sum + each, 0);
}

function tidy(value: number, range: number): number {
  const powerFor = (steps: number) => 10 ** Math.floor(Math.log10(range / steps));
  const step = Math.max(SMALLEST, Math.min(1, powerFor(FEWEST_STEPS)), powerFor(MOST_STEPS));
  return Number((Math.round(value / step) * step).toFixed(3));
}
