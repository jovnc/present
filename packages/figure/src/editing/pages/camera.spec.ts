import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { CameraMotion } from "../../language/pages";
import { Side } from "../../objects/slide";
import { aimCamera, changeMotion } from "./camera";

const AREA = { x: 72, y: 32.5, width: 46 };

describe("choosing what a step shows of a web page", () => {
  it.each([
    [
      "in the call it has",
      1,
      `
  a = WebPage("a.html")
  step()
- a.fade_to((50, 60, 100, 120))  # the table
+ a.fade_to((72, 32.5, 46))  # the table
  step()
`,
    ],
    [
      "in one call of two that share a name",
      1,
      `
  a = WebPage("a.html")
  knee = (72, 32, 46)
  step()
- a.zoom_to(knee)
+ a.zoom_to((72, 32.5, 46))
  step()
  a.fade_to(knee)
`,
    ],
    [
      "in a new line when it has none",
      1,
      `
  a = WebPage("a.html")
  step()
  b = Text("b")
  b.fade_in()
+ a.zoom_to((72, 32.5, 46))

  step()
  a.zoom_to(WHOLE)
`,
    ],
    [
      "from the start, on the step where the page comes in",
      1,
      `
  step()
  a = WebPage("a.html").push_in(RIGHT)
+ a.jump_to((72, 32.5, 46))
  step()
`,
    ],
    [
      "on the step where the page comes back",
      2,
      `
  a = WebPage("a.html")
  step()
  b = WebPage("b.html")
  step()
  a.slide_in()
+ a.jump_to((72, 32.5, 46))
`,
    ],
    [
      "by the name the page has in that step",
      1,
      `
  page = WebPage("a.html")
  step()
+ page.zoom_to((72, 32.5, 46))
  step()
  page = WebPage("b.html")
`,
    ],
    [
      "of a page in a list",
      1,
      `
  pages = [WebPage("a.html")]
  step()
+ pages[0].zoom_to((72, 32.5, 46))
`,
    ],
    [
      "of a page without a name, which gets one",
      1,
      `
- WebPage("a.html")
+ a = WebPage("a.html")
  step()
+ a.zoom_to((72, 32.5, 46))
`,
    ],
    [
      "in one round of a loop",
      2,
      `
  a = WebPage("a.html")
  for i in range(3):
      step()
      Text(i)
+     if i == 1:
+         a.zoom_to((72, 32.5, 46))
`,
    ],
  ])("writes it %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(aimCamera(run(before), step, AREA)?.program.source).toBe(after);
  });

  const LOOP = `a = WebPage("a.html")
for each in [TOP, BOTTOM]:
    step()
    a.zoom_to(each)
`;

  it("writes a whole side by its name", () => {
    const { before, after } = sidesOf(`
  a = WebPage("a.html")
  step()
- a.zoom_to((72, 32.5, 46))
+ a.zoom_to(BOTTOM)
`);
    expect(aimCamera(run(before), 1, Side.Bottom)?.program.source).toBe(after);
  });

  it("says no when a loop would change other steps too", () => {
    expect(aimCamera(run(LOOP), 1, AREA)).toBeNull();
    expect(changeMotion(run(LOOP), 1, CameraMotion.Fade)).toBeNull();
  });
});
