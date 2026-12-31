import { isDeepStrictEqual } from "node:util";

import type { Figure, FigureObject } from "../../packages/figure/src/index";
import type { Trial } from "./cases";

export type Engine = typeof import("../../packages/figure/src/index") & {
  changeRows?: (
    figure: Figure,
    chart: FigureObject,
    moment: { step: number; seconds: number },
    rows: readonly { value: number; label: string }[],
    isRename: boolean,
  ) => { figure: Figure } | null;
};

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
      if (!engine.changeRows)
        return engine.changeValues(figure, chart, moment, values)?.figure ?? null;
      const labels = engine.labelsOf(chart);
      const rows = values.map((value, i) => ({ value, label: labels[i] ?? "" }));
      return engine.changeRows(figure, chart, moment, rows, false)?.figure ?? null;
    }
    default:
      throw new Error("Unknown operation");
  }
}

function data(object: FigureObject) {
  const { shape } = object;
  if ("values" in shape)
    return { values: shape.values, labels: shape.labels.slice(0, shape.values.length) };
  if ("value" in shape) return Number(shape.value);
  return null;
}

function snapshot(engine: Engine, figure: Figure) {
  const frames = figure.stepLengths.map((duration, step) =>
    (duration ? [0, duration / 2, duration] : [0]).map((seconds) =>
      engine
        .inOrder(engine.frameAt(figure, { step, seconds }))
        .map(({ object, visible, look, box, line, blends, pulse }) => ({
          kind: object.shape.kind,
          visible,
          look,
          box,
          line,
          blends,
          pulse,
          data: data(object),
        })),
    ),
  );
  const plays = engine.playsOf(figure).map(({ name, step, start, end, objects }) => ({
    name,
    step,
    start,
    end,
    objects: objects.map((object) => object.id),
  }));
  return { lengths: figure.stepLengths, plays, frames };
}

function observe(engine: Engine, trial: Trial) {
  const input = engine.runFigure(trial.source, (text, size) => text.length * size * 0.5);
  if (!input.ok) return { status: "invalid", error: input.error.code };
  const after = edit(engine, input.figure, trial);
  return { status: after ? "edited" : "refused", ...snapshot(engine, after ?? input.figure) };
}

type Difference = { path: string; before: unknown; after: unknown };

function fields(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function difference(before: unknown, after: unknown, path = "figure"): Difference | null {
  if (isDeepStrictEqual(before, after)) return null;
  if (fields(before) && fields(after)) {
    for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
      const change = difference(before[key], after[key], path + "." + key);
      if (change) return change;
    }
  }
  return { path, before, after };
}

export function compare(base: Engine, head: Engine, trial: Trial) {
  const before = observe(base, trial);
  const after = observe(head, trial);
  if (before.status === "invalid" && after.status === "invalid") return "invalid";
  return difference(before, after);
}

export function reduce(base: Engine, head: Engine, trial: Trial, original: Difference) {
  const lines = trial.source.split("\n");
  for (let i = lines.length - 1; i >= 0; i--) {
    const source = lines.toSpliced(i, 1).join("\n");
    if (isDeepStrictEqual(compare(base, head, { ...trial, source }), original)) lines.splice(i, 1);
  }
  return { ...trial, source: lines.join("\n") };
}
