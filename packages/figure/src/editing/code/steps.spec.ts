import { expect, it } from "vitest";

import { run } from "../../fixtures";
import { stepForLine } from "./steps";

const SOURCE = `bars = Bars([5, 3, 8])
bars.grow()

step()
bars.pulse()
for i in range(2):
    step()
    bars.swap(0, 1)
note = Text("Done")
def dim(thing):
    thing.fade_out()
step()
dim(note)
step()
row = [
    dim(bars),
    note,
]
step()
report = WebPage("report.html")
step()
report.zoom_to(BOTTOM)
`;

it.each([
  ["goes to the step an animation plays in", "bars.pulse()", 0, 1],
  ["goes to the step a line starts", "step()", 0, 1],
  ["goes to the first of a loop's steps", "    bars.swap(0, 1)", 0, 2],
  ["stays when a loop also plays in this step", "    bars.swap(0, 1)", 3, 3],
  ["goes to the first step that shows an object", 'note = Text("Done")', 0, 3],
  ["goes to the step a function it calls plays in", "dim(note)", 0, 4],
  ["goes to the step a function in a list plays in", "    dim(bars),", 0, 5],
  ["goes to the step that shows a web page", 'report = WebPage("report.html")', 0, 6],
  ["goes to the step that moves the camera", "report.zoom_to(BOTTOM)", 0, 7],
  ["stays on the line next to it", "    note,", 0, 0],
  ["stays on a line that does nothing", "\n", 1, 1],
])("%s", (_, line, now, step) => {
  const from = SOURCE.indexOf(line);
  expect(stepForLine(run(SOURCE), { from, to: from + line.trimEnd().length }, now)).toBe(step);
});
