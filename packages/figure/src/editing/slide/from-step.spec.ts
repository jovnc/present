import { expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import type { FigureObject } from "../../objects/object";
import { Color } from "../../objects/slide";
import type { Figure } from "../../run";
import { dropAt } from "./drops";
import { onlyFromStep } from "./from-step";
import { planMoves } from "./plan-move";
import { changeSetting } from "./settings";

const MOMENT = { step: 1, seconds: Infinity };

type Edit = (figure: Figure, picked: readonly FigureObject[]) => Figure | undefined;

const move: Edit = (figure, picked) => {
  const plan = planMoves(figure, picked, MOMENT);
  return plan.ok ? dropAt(plan.moves, { x: 5, y: -3 })?.figure : undefined;
};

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
    (figure, picked) => changeSetting(figure, picked, MOMENT, "color", Color.Red)?.figure,
    `
  box = Box("a")
  step()
  box.pulse()
+ box.recolor(RED)
`,
  ],
  [
    "new words become a change of words",
    (figure, picked) => changeSetting(figure, picked, MOMENT, "text", "b")?.figure,
    `
  box = Box("a")
  step()
  box.pulse()
+ box.change_to("b")
`,
  ],
];

it.each(EDITS)("keeps an edit out of the steps before: %s", (_, edit, diff) => {
  const { before, after } = sidesOf(diff);
  const figure = run(before);
  const edited = edit(figure, figure.objects);
  const only = edited && onlyFromStep(figure, edited, figure.objects, 1);
  expect(only?.figure.program.source).toBe(after);
});

it("never undoes another edit made before it", () => {
  const figure = run('box = Box("a", at=(20, 20))\nstep()\nbox.pulse()\n');
  const moved = move(figure, figure.objects) ?? figure;
  const both = changeSetting(moved, moved.objects, MOMENT, "color", Color.Red)?.figure ?? moved;
  expect(onlyFromStep(figure, both, figure.objects, 1)).toBeNull();
  const only = onlyFromStep(moved, both, figure.objects, 1);
  expect(only?.figure.program.source).toBe(`${moved.program.source}box.recolor(RED)\n`);
});

it.each([
  ["the steps before never show", 'step()\nbox = Box("a", at=(20, 20))\n'],
  [
    "would leave behind what sits beside it",
    'box = Box("a", at=(20, 20))\nCircle().next_to(box, RIGHT)\nstep()\n',
  ],
])("leaves alone an edit that %s", (_, source) => {
  const figure = run(source);
  const picked = figure.objects.slice(0, 1);
  const edited = move(figure, picked);
  expect(edited && onlyFromStep(figure, edited, picked, 1)).toBeNull();
});
