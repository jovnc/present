import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { removeStep } from "./remove";

describe("deleting from the timeline", () => {
  it("closes the gap a step leaves", () => {
    const { before, after } = sidesOf(`
  a = Text("a")
  a.fade_in()

- step()
- wait(2)
- a.pulse()
-
  step()
  a.fade_out()
`);
    expect(removeStep(run(before), 1)?.program.source).toBe(after);
  });

  it("keeps a step whose wait shares its line with other code", () => {
    const shared = 'row = []\nstep()\nwait(2); row.append("a")\nstep()\nText(len(row))\n';
    expect(removeStep(run(shared), 1)).toBeNull();
  });

  it.each([
    [
      "makes what a later one goes to",
      "row = []\nfor i in range(3):\n    step()\n    row.append(Box())\nstep()\na.glide_to(row[0])\n",
    ],
    [
      "counts how long a later one waits",
      "t = 1\nstep()\nfor t in [2, 3]:\n    a.pulse()\nstep()\nwait(t)\n",
    ],
    [
      "decides which of two later ones plays first",
      `step()
a.change_to("b")
step()
with together:
    a.pulse(delay=0 if a.text == "a" else 1)
    Circle().fade_in(delay=1 if a.text == "a" else 0)
`,
    ],
  ])("keeps a step that %s", (_, source) => {
    expect(removeStep(run(`a = Text("a")\n${source}`), 1)).toBeNull();
  });

  it("takes a step out of a loop, unless later steps need it", () => {
    const { before, after } = sidesOf(`
  a = Text("a")
  for i in range(3):
+     if i == 1:
+         continue
      step()
      a.pulse()
`);
    expect(removeStep(run(before), 2)?.program.source).toBe(after);
    const growing =
      'a = Text("a")\nfor i in range(3):\n    step()\n    a.change_to(a.text + "a")\n';
    expect(removeStep(run(growing), 2)).toBeNull();
  });
});
