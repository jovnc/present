import { expect, it } from "vitest";

import { run, sidesOf } from "../../../fixtures";
import type { FigureObject } from "../../../objects/object";
import { Color } from "../../../objects/slide";
import type { Figure } from "../../../run";
import { moveEnd } from "../adding/lines";
import { alignObjects } from "../changing/arrange";
import { changeSetting } from "../changing/settings";
import { changeStyle } from "../changing/styles";
import { dropAt } from "../moving/drops";
import { planMoves } from "../moving/plan-move";
import { changesEarlier, goneFromStep, inEveryStep, onlyFromStep } from "./from-step";

const MOMENT = { step: 1, seconds: Infinity };

type Edit = (
  figure: Figure,
  picked: readonly FigureObject[],
) => { figure: Figure; base?: Figure } | null;

const move: Edit = (figure, picked) => {
  const plan = planMoves(figure, picked, MOMENT);
  return plan.ok ? dropAt(plan.moves, { x: 5, y: -3 }) : null;
};

const moved = (figure: Figure, picked: readonly FigureObject[]) =>
  move(figure, picked)?.figure ?? figure;

const EDITS: [what: string, edit: Edit, diff: string][] = [
  [
    "a move becomes a glide",
    move,
    `
  box = Box("a", at=(20, 20))
  step()
  box.pulse()
+ box.glide_to((25, 17))
`,
  ],
  [
    "a new colour becomes a recolour",
    (figure, picked) => changeSetting(figure, picked, MOMENT, "color", Color.Red),
    `
  box = Box("a")
  step()
  box.pulse()
+ box.recolor(RED)
`,
  ],
  [
    "a new colour becomes a recolour, though the first thing has it already",
    (figure, picked) => changeSetting(figure, picked, MOMENT, "color", Color.Red),
    `
  a = Box("a", at=(20, 20), color=RED)
  b = Box("b", at=(60, 20))
  step()
  a.pulse()
+ with together:
+     a.recolor(RED)
+     b.recolor(RED)
`,
  ],
  [
    "new words become a change of words",
    (figure, picked) => changeSetting(figure, picked, MOMENT, "text", "b"),
    `
  box = Box("a")
  step()
  box.pulse()
+ box.change_to("b")
`,
  ],
  [
    "lining things up moves each by its own way",
    (figure, picked) => {
      const lined = alignObjects(figure, picked, MOMENT, { axis: "y", share: 0 });
      return lined && { figure: lined };
    },
    `
  a = Box("a", at=(20, 20))
  b = Box("b", at=(50, 30))
  step()
  a.pulse()
+ with together:
+     a.glide_to((20, 25))
+     b.glide_to((50, 25))
`,
  ],
  [
    "only the colour of a pasted style can wait for a step",
    (figure, picked) => changeStyle(figure, picked, MOMENT, { color: Color.Red, solid: true }),
    `
- box = Box("a")
+ box = Box("a", solid=True)
  step()
  box.pulse()
+ box.recolor(RED)
`,
  ],
];

it.each(EDITS)("keeps an edit out of the steps before: %s", (_, edit, diff) => {
  const { before, after } = sidesOf(diff);
  const figure = run(before);
  const edited = edit(figure, figure.objects);
  const only = edited && onlyFromStep(edited.base ?? figure, edited.figure, figure.objects, 1);
  expect(only?.figure.program.source).toBe(after);
});

it("puts what was dragged twice in one step into every step", () => {
  const { before, after } = sidesOf(`
- box = Box("a", at=(20, 20))
+ box = Box("a", at=(30, 14))
  step()
  box.pulse()
`);
  const figure = run(before);
  const { objects } = figure;
  const once = onlyFromStep(figure, moved(figure, objects), objects, 1)?.figure ?? figure;
  const twice = moved(once, once.objects);
  expect(changesEarlier(once, twice, 1)).toBe(false);
  expect(inEveryStep(figure, twice, twice.objects, 1)?.program.source).toBe(after);
});

it.each([
  [
    "with the arrow that joins it",
    `
  a = Box("a", at=(20, 20))
  b = Box("b", at=(60, 20))
  arrow = Arrow(a, b)
  arrow.draw()
  step()
  b.pulse()
+ a.fade_out()
+ arrow.fade_out()
`,
  ],
  [
    "though it had gone again before the step",
    `
  a = Box("a", at=(20, 20))
  a.fade_in()
  a.fade_out()
  step()
  a.fade_in()
+ a.fade_out()
`,
  ],
  [
    "and takes away what only came in this step",
    `
  a = Box("a", at=(20, 20))
  b = Box("b", at=(60, 20))
  step()
- late = Box("a", at=(20, 40))
- arrow = Arrow(late, b)
- arrow.draw()
+ a.fade_out()
`,
  ],
])("fades a thing out where it is deleted, %s", (_, diff) => {
  const { before, after } = sidesOf(diff);
  const figure = run(before);
  const picked = figure.objects.filter(({ initial }) => initial.text === "a");
  expect(goneFromStep(figure, picked, 1)?.program.source).toBe(after);
});

it.each([
  ["only came in this step", 'b = Box("b")\nstep()\na = Box("a")\n', 1],
  [
    "would go from the step before too",
    'a = Box("a")\nfor i in [1, 1]:\n    a.pulse()\n    step()\n',
    1,
  ],
  [
    "would go from an older step too",
    'a = Box("a")\nfor i in [1, 1]:\n    a.fade_in()\n    step()\n    a.fade_out()\n    step()\n',
    2,
  ],
])("never fades out a thing that %s", (_, source, step) => {
  const figure = run(source);
  const picked = figure.objects.filter(({ initial }) => initial.text === "a");
  expect(goneFromStep(figure, picked, step)).toBeNull();
});

it("never slides a line whose end was swung across the other", () => {
  const figure = run("line = Line((30, 20), (40, 30))\nstep()\nline.pulse()\n");
  const [line] = figure.objects;
  const swung = line && moveEnd(figure, line, MOMENT, 1, { x: 20, y: 30 });
  expect(swung?.program.source).toContain("Line((30, 20), (20, 30))");
  expect(swung && onlyFromStep(figure, swung, figure.objects, 1)).toBeNull();
});

it("never undoes another edit made before it", () => {
  const figure = run('box = Box("a", at=(20, 20))\nstep()\nbox.pulse()\n');
  const first = moved(figure, figure.objects);
  const both = changeSetting(first, first.objects, MOMENT, "color", Color.Red)?.figure ?? first;
  expect(onlyFromStep(figure, both, figure.objects, 1)).toBeNull();
  const only = onlyFromStep(first, both, figure.objects, 1);
  expect(only?.figure.program.source).toBe(`${first.program.source}box.recolor(RED)\n`);
});

it.each([
  ["the steps before never show", 'step()\nbox = Box("a", at=(20, 20))\n', false],
  [
    "would leave behind what sits beside it",
    'box = Box("a", at=(20, 20))\nCircle().next_to(box, RIGHT)\nstep()\n',
    true,
  ],
  [
    "would play in the steps before too",
    'box = Box("a", at=(20, 20))\nfor i in [1, 1]:\n    box.pulse()\n    step()\n',
    true,
  ],
])("leaves alone an edit that %s", (_, source, isEarlier) => {
  const figure = run(source);
  const picked = figure.objects.slice(0, 1);
  const edited = moved(figure, picked);
  expect(onlyFromStep(figure, edited, picked, 1)).toBeNull();
  expect(changesEarlier(figure, edited, 1)).toBe(isEarlier);
});
