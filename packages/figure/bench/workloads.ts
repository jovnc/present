import type { Drawn, Figure, FigureObject, Point } from "../src";
import { generateFigure, type Size, upTo } from "./generate";

export type Engine = typeof import("../src");

type Opened = { engine: Engine; source: string; size: Size; figure: Figure; step: number };
type Prepared = { run: () => unknown; isRight: () => boolean };
type Workload = (opened: Opened) => Prepared;

const MOVE_BY = { x: 2, y: 1 };
const LONGER_BY = 0.5;
const NEW_COLOR = "#123456";
const FRAMES_PER_SECOND = 60;
const PICKED = 5;

const measure = (text: string, size: number) => text.length * size * 0.5;

export const WORKLOADS: Record<string, Workload> = {
  "open: run the source": ({ engine, source, size }) =>
    prepared(
      () => open(engine, source),
      ({ stepLengths, names }) =>
        stepLengths.length === size.steps + 1 && names.has(`box_${size.boxes - 1}`),
    ),

  "open: list the timeline": ({ engine, figure, size }) =>
    prepared(
      () => engine.tracksOf(figure),
      (tracks) => {
        const plays = new Set(tracks.flatMap((track) => track.plays.map((play) => play.step)));
        return plays.size === size.steps + 1;
      },
    ),

  "open: draw every step": ({ engine, figure, size }) =>
    prepared(
      () =>
        figure.stepLengths.map((_, step) => engine.frameAt(figure, { step, seconds: Infinity })),
      (frames) =>
        frames.length === size.steps + 1 &&
        frames.every((frame) => frame.filter(({ visible }) => visible).length >= size.boxes),
    ),

  "play: draw one frame": ({ engine, figure, step }) => {
    const count = Math.round((figure.stepLengths[step] ?? 0) * FRAMES_PER_SECOND);
    const moments = upTo(count).map((frame) => ({ step, seconds: frame / FRAMES_PER_SECOND }));
    const glide = glideIn(engine, figure, step);
    const placeIn = (frame: Drawn[]) => frame[glide.objects[0]?.id ?? -1]?.box.x;
    const places = new Set(moments.map((moment) => placeIn(engine.frameAt(figure, moment))));
    let next = 0;
    return prepared(
      () => engine.frameAt(figure, moments[next++ % count] ?? { step, seconds: 0 }),
      () => places.size > 10,
    );
  },

  "edit: move a box": (opened) => moving(opened, boxIn(opened)),

  "edit: move a circle made in a loop": (opened) => moving(opened, circleIn(opened)),

  "edit: recolor a box": (opened) => {
    const { engine, figure, step } = opened;
    const box = boxIn(opened);
    return prepared(
      () => engine.changeSetting(figure, [box], atRest(step), "color", NEW_COLOR),
      ({ figure: after }) =>
        engine.settingOf(engine.frameAt(after, atRest(step)), box, "color") === NEW_COLOR,
    );
  },

  "edit: make an animation longer": ({ engine, figure, step }) => {
    const play = glideIn(engine, figure, step);
    const to = { step, start: play.start, end: play.end + LONGER_BY };
    return prepared(
      () => engine.retimer(figure, play)(to),
      ({ figure: after }) => isNear(glideIn(engine, after, step).end, to.end),
    );
  },

  "edit: duplicate a box": (opened) => {
    const { engine, figure, step } = opened;
    const box = boxIn(opened);
    return prepared(
      () => engine.pasteObjects(figure, engine.copyObjects(figure, [box], atRest(step)), step),
      ({ figure: after }) => labelled(after, box.look.text).length === 2,
    );
  },

  "edit: remove a box": (opened) => {
    const { engine, figure, step } = opened;
    const box = boxIn(opened);
    const picked = [box, ...engine.linesJoining(figure, [box])];
    return prepared(
      () => engine.removeObjects(figure, picked, atRest(step)),
      (after) =>
        labelled(after, box.look.text).length === 0 &&
        after.objects.length === figure.objects.length - picked.length,
    );
  },
};

export function openFigure(engine: Engine, size: Size): Opened {
  const source = generateFigure(size);
  const step = Math.ceil(size.steps / 2);
  return { engine, source, size, figure: open(engine, source), step };
}

function prepared<Result>(
  act: () => Result | null,
  isRight: (result: Result) => boolean,
): Prepared {
  const run = () => {
    const result = act();
    if (result === null) throw new Error("The figure engine refused this edit");
    return result;
  };
  return { run, isRight: () => isRight(run()) };
}

function open({ runFigure }: Engine, source: string): Figure {
  const result = runFigure(source, measure);
  if (!result.ok) throw new Error(`The generated figure fails with ${result.error.code}`);
  return result.figure;
}

function moving({ engine, figure, step }: Opened, object: FigureObject): Prepared {
  const placeIn = (each: Figure): Point | undefined =>
    engine.frameAt(each, atRest(step))[object.id]?.box;
  const before = placeIn(figure);
  return prepared(
    () => {
      const plan = engine.planMoves(figure, [object], atRest(step));
      return plan.ok ? engine.dropAt(plan.moves, MOVE_BY) : null;
    },
    ({ figure: after }) => {
      const place = placeIn(after);
      if (!before || !place) return false;
      return isNear(place.x - before.x, MOVE_BY.x) && isNear(place.y - before.y, MOVE_BY.y);
    },
  );
}

function boxIn({ figure }: Opened): FigureObject {
  return found(labelled(figure, `Job ${PICKED}`)[0]);
}

function circleIn({ figure }: Opened): FigureObject {
  return found(figure.objects.at(-1));
}

function glideIn({ playsOf }: Engine, figure: Figure, step: number) {
  return found(playsOf(figure).find((play) => play.step === step && play.name === "glide_to"));
}

function labelled({ objects }: Figure, text: string): FigureObject[] {
  return objects.filter(({ look }) => look.text === text);
}

function atRest(step: number) {
  return { step, seconds: Infinity };
}

function found<Item>(item: Item | undefined): Item {
  if (item === undefined) throw new Error("The generated figure lacks something it should have");
  return item;
}

function isNear(one: number, other: number): boolean {
  return Math.abs(one - other) < 1e-6;
}
