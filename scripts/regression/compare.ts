import { isDeepStrictEqual } from "node:util";

import type { Figure, FigureObject } from "../../packages/figure/src/index";
import type { Trial } from "./cases";

const REQUIRED = [
  "runFigure",
  "frameAt",
  "inOrder",
  "playsOf",
  "planMoves",
  "dropAt",
  "changeSetting",
  "removeObjects",
  "copyObjects",
  "pasteObjects",
  "retimer",
  "valuesOf",
] as const;
type FigureAPI = typeof import("../../packages/figure/src/index");
type ChartAPI =
  | { changeRows?: undefined; changeValues: FigureAPI["changeValues"] }
  | {
      labelsOf: FigureAPI["labelsOf"];
      changeRows: (
        figure: Figure,
        chart: FigureObject,
        moment: { step: number; seconds: number },
        rows: readonly { value: number; label: string }[],
        isRename: boolean,
      ) => { figure: Figure } | null;
    };

export type Engine = Pick<FigureAPI, (typeof REQUIRED)[number]> & ChartAPI;

export function checkEngine(engine: unknown, revision: string): asserts engine is Engine {
  if (!fields(engine)) throw new Error(`No figure exports in ${revision}`);
  const chartAPI = typeof engine.changeRows === "function" ? "labelsOf" : "changeValues";
  const required = [...REQUIRED, chartAPI] as const;
  const unavailable = required.filter((name) => typeof engine[name] !== "function");
  if (unavailable.length)
    throw new Error(`Missing figure exports in ${revision}: ${unavailable.join(", ")}`);
}

function edit(engine: Engine, figure: Figure, { operation, pick, amount }: Trial): Figure | null {
  const step = figure.stepLengths.length - 1;
  const moment = { step, seconds: Infinity };
  const objects = figure.objects.filter(({ shape }) => !("chart" in shape));
  const object = objects[pick % objects.length];
  if (!object) return null;
  switch (operation) {
    case "move": {
      const plan = engine.planMoves(figure, [object], moment);
      return plan.ok
        ? (engine.dropAt(plan.moves, { x: amount, y: -amount })?.figure ?? null)
        : null;
    }
    case "resize": {
      const { shape } = object;
      if ("width" in shape)
        return (
          engine.changeSetting(figure, [object], moment, "width", shape.width + amount)?.figure ??
          null
        );
      if ("radius" in shape)
        return (
          engine.changeSetting(figure, [object], moment, "radius", shape.radius + amount)?.figure ??
          null
        );
      return null;
    }
    case "delete":
      return engine.removeObjects(figure, [object], moment);
    case "duplicate":
      return (
        engine.pasteObjects(figure, engine.copyObjects(figure, [object], moment), step)?.figure ??
        null
      );
    case "recolor":
      return engine.changeSetting(figure, [object], moment, "color", "PURPLE")?.figure ?? null;
    case "retime": {
      const plays = engine.playsOf(figure);
      const play = plays[pick % plays.length];
      if (!play) return null;
      const by = amount / 10;
      return (
        engine.retimer(
          figure,
          play,
        )({ step: play.step, start: play.start + by, end: play.end + by })?.figure ?? null
      );
    }
    case "drop-row": {
      const chart = objects.find((each) => (engine.valuesOf(each)?.length ?? 0) > 1);
      if (!chart) return null;
      const values = engine.valuesOf(chart)!.slice(0, -1);
      if (typeof engine.changeRows !== "function")
        return engine.changeValues(figure, chart, moment, values)?.figure ?? null;
      const labels = engine.labelsOf(chart);
      const rows = values.map((value, i) => ({ value, label: labels[i] ?? "" }));
      return engine.changeRows(figure, chart, moment, rows, false)?.figure ?? null;
    }
    default:
      throw new Error("Unknown operation");
  }
}

function shapeOf({ shape }: FigureObject) {
  if ("values" in shape) return { ...shape, labels: shape.labels.slice(0, shape.values.length) };
  if ("value" in shape) return { ...shape, chart: shape.chart.id, value: Number(shape.value) };
  if ("chart" in shape) return { ...shape, chart: shape.chart.id };
  if ("start" in shape) {
    return {
      ...shape,
      start: "id" in shape.start ? shape.start.id : shape.start,
      end: "id" in shape.end ? shape.end.id : shape.end,
    };
  }
  return shape;
}

function comments({ source, tree }: Figure["program"]) {
  const result: string[] = [];
  tree.iterate({
    enter({ name, from, to }) {
      if (name === "Comment") result.push(source.slice(from, to));
    },
  });
  return result;
}

function observe(engine: Engine, trial: Trial) {
  const input = engine.runFigure(trial.source, (text, size) => text.length * size * 0.5);
  if (!input.ok) return { status: "invalid" } as const;
  const edited = edit(engine, input.figure, trial);
  const figure = edited ?? input.figure;
  const plays = engine.playsOf(figure).map(({ name, step, start, end, objects }) => ({
    name,
    step,
    start,
    end,
    objects: objects.map((object) => object.id),
  }));
  return { status: edited ? "edited" : "refused", engine, figure, plays } as const;
}

type Observation = Exclude<ReturnType<typeof observe>, { status: "invalid" }>;

function sampleTimes(before: Observation, after: Observation) {
  const steps = Math.max(before.figure.stepLengths.length, after.figure.stepLengths.length);
  const times = Array.from({ length: steps }, () => new Set([0]));
  for (const { figure, plays } of [before, after]) {
    figure.stepLengths.forEach((length, step) => times[step]!.add(length / 2).add(length));
    for (const { step, start, end } of plays) {
      if (end <= start) continue;
      for (const fraction of [0.25, 0.5, 0.75]) times[step]!.add(start + (end - start) * fraction);
    }
  }
  return times.map((step) => [...step].toSorted((a, b) => a - b));
}

function snapshot({ engine, figure, plays }: Observation, times: number[][]) {
  const frames = figure.stepLengths.map((_, step) =>
    times[step]!.map((seconds) =>
      engine
        .inOrder(engine.frameAt(figure, { step, seconds }))
        .map(({ object, ...drawn }) => ({ kind: object.shape.kind, ...drawn })),
    ),
  );
  return {
    lengths: figure.stepLengths,
    plays,
    frames,
    shapes: figure.objects.map(shapeOf),
    comments: comments(figure.program),
  };
}

type Difference = { path: string; before: unknown; after: unknown };

function fields(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function differences(before: unknown, after: unknown, path = "figure"): Difference[] {
  if (isDeepStrictEqual(before, after)) return [];
  if (typeof before === "number" && typeof after === "number" && Math.abs(before - after) <= 1e-9)
    return [];
  if (Array.isArray(before) && Array.isArray(after) && before.length !== after.length)
    return [{ path: path + ".length", before: before.length, after: after.length }];
  if (fields(before) && fields(after) && Array.isArray(before) === Array.isArray(after)) {
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    return [...keys].flatMap((key) => differences(before[key], after[key], path + "." + key));
  }
  return [{ path, before, after }];
}

export function compare(base: Engine, head: Engine, trial: Trial) {
  const before = observe(base, trial);
  const after = observe(head, trial);
  if (before.status !== after.status)
    return differences(before.status, after.status, "figure.status");
  if (before.status === "invalid" || after.status === "invalid") return "invalid";
  const times = sampleTimes(before, after);
  return differences(snapshot(before, times), snapshot(after, times));
}

export function reduce(base: Engine, head: Engine, trial: Trial, original: Difference) {
  const lines = trial.source.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const source = lines.toSpliced(i, 1).join("\n");
    const result = compare(base, head, { ...trial, source });
    if (result !== "invalid" && result.some((change) => isDeepStrictEqual(change, original)))
      lines.splice(i, 1);
  }
  return { ...trial, source: lines.join("\n") };
}
