import { expect, it } from "vitest";

import { frameAt } from "../../../animation/frame";
import { run, sidesOf } from "../../../fixtures";
import { changeStyle, styleOf } from "./styles";

const LAST = { step: Infinity, seconds: Infinity };

it.each([
  [
    "every part of it that differs, but not its angle, in one go",
    `
  a = Box("a", at=(20, 20), color=RED, solid=True, size=3, rotation=30)
- b = Box("b", at=(50, 20))
+ b = Box("b", at=(50, 20), color=RED, solid=True, size=3)
`,
  ],
  [
    "only what the other thing has too",
    `
  a = Text("a", at=(20, 20), color=RED, bold=True, size=6)
- b = Arrow((40, 20), (60, 20))
+ b = Arrow((40, 20), (60, 20), color=RED)
`,
  ],
  [
    "text size to words, never to an icon",
    `
  a = Text("a", at=(20, 20), size=6)
  b = Icon("rocket", at=(50, 20))
`,
  ],
  [
    "no colour to a picture",
    `
  a = Text("a", at=(20, 20), color=RED)
  b = Image("b.png", at=(50, 20))
`,
  ],
])("copies onto another thing %s", (_, diff) => {
  const { before, after } = sidesOf(diff);
  const figure = run(before);
  const [from, onto] = figure.objects;
  if (!from || !onto) throw new Error("There must be two things");
  const style = styleOf(frameAt(figure, LAST), from, figure.measure);
  expect(changeStyle(figure, [onto], LAST, style)?.figure.program.source).toBe(after);
});
