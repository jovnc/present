import { expect, it } from "vitest";

import { type Drawn, frameAt, seenIn } from "../animation/frame";
import { run } from "../fixtures";
import type { FigureObject, Moment } from "../objects/object";
import { ObjectKind } from "../objects/shape";
import { Color, type Point } from "../objects/slide";
import type { Figure } from "../run";
import { editsBetween } from "./code/diff";
import { applyEdits } from "./program/edits";
import { copyObjects, pasteObjects } from "./slide/adding/copies";
import { addObject, addStep, objectsMadeIn } from "./slide/adding/insert";
import { linesJoining, removeObjects } from "./slide/adding/remove";
import { changeSetting, type Setup } from "./slide/changing/settings";
import { resizeObject } from "./slide/changing/sizes";
import { changeStyle } from "./slide/changing/styles";
import { dropAt } from "./slide/moving/drops";
import { planMoves } from "./slide/moving/plan-move";
import { isNear } from "./slide/moving/positions";
import { onlyFromStep } from "./slide/steps/from-step";
import { moveStep } from "./timeline/move-step";
import { removeStep } from "./timeline/remove";

const START = `title = Text("Plan", at=(50, 6))
a = Box("a", at=(15, 20), width=14, height=8)
b = Circle("b", at=(40, 20), radius=5)
link = Arrow(a, b)
row = [Star(at=(20 + i * 12, 45)) for i in range(3)]
bars = Bars([3, 5, 2], at=(80, 40), width=20, height=15)
title.fade_in()

step()
for star in row:
    star.pulse()

step()
b.recolor(TEAL)
late = Text("late", at=(70, 12))
late.fade_in()

for i in range(2):
    step()
    row[i].glide_to((20 + i * 12, 35))
`;

const SEEDS = Array.from({ length: 8 }, (_, index) => index + 1);
const TRIES = 20;
const CLOSE = 0.01;
const COLORS = [Color.Red, Color.Blue, Color.Green, Color.Pink];

type Turn = {
  figure: Figure;
  step: number;
  end: Moment;
  picked: FigureObject[];
  below: (count: number) => number;
};

type Edited = {
  figure: Figure | null | undefined;
  isDone: (after: Drawn[]) => boolean;
  touched?: readonly FigureObject[];
  from?: number;
  stepBefore?: (step: number) => number | null;
};

const EDITS: Record<string, (turn: Turn) => Edited | null> = {
  move(turn) {
    const { figure, end, picked, below } = turn;
    const by = { x: below(21) / 2 - 5, y: below(21) / 2 - 5 };
    const plan = planMoves(figure, picked, end);
    const drop = plan.ok ? dropAt(plan.moves, by) : null;
    const before = frameAt(figure, end);
    const isMoved =
      (after: Drawn[]) =>
      ({ id }: FigureObject) =>
        isAt(after[id]?.box, {
          x: (before[id]?.box.x ?? 0) + by.x,
          y: (before[id]?.box.y ?? 0) + by.y,
        });
    return changed(turn, plan.ok && drop && { ...drop, others: plan.others }, (after) =>
      picked.filter(({ shape }) => !("start" in shape)).every(isMoved(after)),
    );
  },

  resize(turn) {
    const { figure, end, below } = turn;
    const object = turn.picked.find(({ shape }) => "solid" in shape && "width" in shape);
    const old = object && frameAt(figure, end)[object.id]?.box;
    if (!old) return null;
    const [width, height] = [4 + below(30) / 2, 4 + below(20) / 2];
    const sizes = new Map([["width", width] as const, ["height", height] as const]);
    const setup = resizeObject(figure, object, end, sizes, { x: -1, y: -1 });
    const middle = { x: old.x + (width - old.width) / 2, y: old.y + (height - old.height) / 2 };
    return changed({ ...turn, picked: [object] }, setup, (after) => {
      const box = after[object.id]?.box;
      return box?.width === width && box.height === height && isAt(box, middle);
    });
  },

  recolor(turn) {
    const { figure, end, picked, below } = turn;
    const color = COLORS[below(COLORS.length)] ?? Color.Red;
    return changed(turn, changeSetting(figure, picked, end, "color", color), (after) =>
      picked.every(({ id, parts: [first] }) => after[first?.id ?? id]?.look.color === color),
    );
  },

  restyle(turn) {
    const { figure, end, picked, below } = turn;
    const color = COLORS[below(COLORS.length)] ?? Color.Red;
    return changed(turn, changeStyle(figure, picked, end, { color, solid: true }), (after) =>
      picked.every(({ id, parts: [first] }) => {
        const [whole, part] = [after[id], after[first?.id ?? id]];
        const isSolid = !whole || !("solid" in whole.object.shape) || whole.object.shape.solid;
        return part?.look.color === color && isSolid;
      }),
    );
  },

  duplicate({ figure, step, end, picked }) {
    const pasted = pasteObjects(figure, copyObjects(figure, picked, end), step);
    const isDone = () => pasted !== null && objectsMadeIn(pasted).length === picked.length;
    return { figure: pasted?.figure, isDone };
  },

  add({ figure, step, below }) {
    const at = { x: 10 + below(80), y: 10 + below(35) };
    const added = addObject(figure, { kind: ObjectKind.Box }, step, at);
    const isDone = (after: Drawn[]) => seenIn(after).some(({ box }) => isAt(box, at));
    return { figure: added?.figure, isDone };
  },

  delete({ figure, end, picked }) {
    const touched = [...picked, ...linesJoining(figure, picked)];
    const left = looksAt(figure, end.step, touched).length;
    const isDone = (after: Drawn[]) => seenIn(after).length === left;
    return { figure: removeObjects(figure, touched, end), isDone, touched };
  },

  addStep({ figure, step }) {
    const added = addStep(figure, step)?.figure;
    const isDone = () => added?.stepLengths.length === figure.stepLengths.length + 1;
    return { figure: added, isDone, stepBefore: (each) => (each > step ? each - 1 : each) };
  },

  moveStep({ figure, step, below }) {
    const to = below(figure.stepLengths.length);
    const [first, last] = [Math.min(step, to), Math.max(step, to)];
    const moved = moveStep(figure, step, to);
    return {
      figure: moved,
      isDone: () => isNear(moved?.stepLengths[to] ?? 0, figure.stepLengths[step] ?? 0),
      touched: playingIn(figure, first, last),
      from: first,
      stepBefore: (each) => (each < first || each > last ? each : null),
    };
  },

  removeStep({ figure, step }) {
    const removed = removeStep(figure, step);
    const left = removed?.stepLengths.map((_, each) => looksAt(removed, each));
    const others = figure.stepLengths.map((_, each) => looksAt(figure, each)).toSpliced(step, 1);
    return {
      figure: removed,
      isDone: () => JSON.stringify(left) === JSON.stringify(others),
      stepBefore: (each) => (each < step ? each : each + 1),
    };
  },
};

it.each(SEEDS)(
  "keeps each of a run of edits to what it should change, with seed %i",
  { timeout: 20_000 },
  (seed) => {
    const below = randomFrom(seed);
    const trace: string[] = [];
    const faults: string[] = [];
    const refused = new Set(Object.keys(EDITS));
    let figure = run(START);
    for (const [name, edit] of shuffled(
      [...Object.entries(EDITS), ...Object.entries(EDITS)],
      below,
    )) {
      const edited = attempt(figure, edit, below);
      if (!edited) {
        trace.push(`${name}: refused`);
        continue;
      }
      refused.delete(name);
      const typed = editsBetween(figure.program.source, edited.figure.program.source);
      trace.push(`${name} in step ${edited.step}: ${JSON.stringify(typed)}`);
      faults.push(...faultsIn(figure, edited));
      if (faults.length > 0) break;
      figure = edited.figure;
    }
    expect(faults.length > 0 ? [...faults, ...trace, figure.program.source] : []).toEqual([]);
    expect([...refused]).toEqual([]);
  },
);

function attempt(figure: Figure, edit: (turn: Turn) => Edited | null, below: Turn["below"]) {
  for (let tries = 0; tries < TRIES; tries += 1) {
    const step = below(figure.stepLengths.length);
    const end = { step, seconds: Infinity };
    const seen = seenIn(frameAt(figure, end)).map(({ object }) => object);
    const wholes = seen.filter(({ shape }) => !("chart" in shape));
    const picked = shuffled(wholes, below).slice(0, 1 + below(2));
    const edited = picked.length > 0 ? edit({ figure, step, end, picked, below }) : null;
    const after = edited?.figure;
    if (after && after.program.source !== figure.program.source) {
      return { ...edited, figure: after, step };
    }
  }
  return null;
}

function changed(
  { figure, step, picked }: Turn,
  setup: (Setup & { base?: Figure }) | null | false,
  isDone: Edited["isDone"],
): Edited | null {
  if (!setup || setup.others > 0) return null;
  const { base = figure } = setup;
  const only = onlyFromStep(base, setup.figure, picked, step)?.figure;
  const from = only && base === figure ? step : 0;
  return {
    figure: only ?? setup.figure,
    isDone,
    touched: [...picked, ...linesJoining(figure, picked)],
    from,
  };
}

function faultsIn(
  before: Figure,
  {
    figure: after,
    step,
    isDone,
    touched = [],
    from = 0,
    stepBefore = (each) => each,
  }: Edited & { figure: Figure; step: number },
): string[] {
  const [old, source] = [before.program.source, after.program.source];
  const steps = [...after.stepLengths.keys()];
  const isKept = (each: number) => {
    const earlier = stepBefore(each);
    if (earlier === null) return true;
    const looks = looksAt(after, each);
    return looksAt(before, earlier, each < from ? [] : touched).every((look) =>
      looks.includes(look),
    );
  };
  const checks = {
    "did not do what was asked": isDone(frameAt(after, { step, seconds: Infinity })),
    "changed something else": steps.every(isKept),
    "typing it into the code gives other code":
      applyEdits(old, editsBetween(old, source)) === source,
    "its code plays otherwise": filmOf(run(source)) === filmOf(after),
    "drew something with no valid box": steps.every((each) =>
      seenIn(frameAt(after, { step: each, seconds: Infinity })).every(isDrawable),
    ),
  };
  return Object.entries(checks).flatMap(([fault, isRight]) => (isRight ? [] : [fault]));
}

function filmOf(figure: Figure): string {
  const looks = figure.stepLengths.map((_, step) => looksAt(figure, step));
  return JSON.stringify([figure.stepLengths, looks]);
}

function isDrawable({ box: { x, y, width, height }, line }: Drawn): boolean {
  return (
    [x, y, width, height].every(Number.isFinite) && (line !== null || Math.min(width, height) > 0)
  );
}

function looksAt(figure: Figure, step: number, without: readonly FigureObject[] = []): string[] {
  const gone = new Set(without.flatMap((object) => [object, ...object.parts]));
  return seenIn(frameAt(figure, { step, seconds: Infinity }))
    .filter(({ object }) => !gone.has(object))
    .map(({ object: { shape }, look, box, line }) =>
      JSON.stringify([shape.kind, "solid" in shape && shape.solid, look, box, line]),
    );
}

function playingIn(figure: Figure, first: number, last: number): FigureObject[] {
  const isDuring = ({ step }: Moment) => step >= first && step <= last;
  const playing = figure.objects.filter(({ made, clips, parts }) =>
    [made, ...clips, ...parts.flatMap((part) => part.clips)].some(isDuring),
  );
  return [...playing, ...linesJoining(figure, playing)];
}

function isAt(box: Point | undefined, { x, y }: Point): boolean {
  return box !== undefined && isNear(box.x, x, CLOSE) && isNear(box.y, y, CLOSE);
}

function shuffled<Item>(items: readonly Item[], below: Turn["below"]): Item[] {
  const left = [...items];
  return items.flatMap(() => left.splice(below(left.length), 1));
}

function randomFrom(seed: number): Turn["below"] {
  let state = seed;
  return (count) => {
    state = (state * 48_271) % 2_147_483_647;
    return state % count;
  };
}
