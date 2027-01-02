import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { removePage } from "./remove-page";
import { pagesIn } from "./showing";

describe("deleting a web page", () => {
  it.each([
    [
      "with its entrances and camera moves, and keeps every step",
      `
- a = WebPage("a.html")
- a.slide_in()
  Box()
  step()
- a.zoom_to(BOTTOM)
  step()
  b = WebPage("b.html")
  step()
- a.load_in()
- a.jump_to(TOP)
  Text("a")
`,
    ],
    [
      "when it does everything on one line",
      `
  step()
- WebPage("a.html").load_in().zoom_to(TOP)
  Text("a")
`,
    ],
    [
      "out of a list",
      `
- pages = [WebPage("a.html"), Box()]
+ pages = [Box()]
  step()
`,
    ],
  ])("takes it out %s", (_, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    expect(removePage(figure, pagesIn(figure)[0]!)?.program.source).toBe(after);
  });

  it("says no when the same code makes other pages", () => {
    const figure = run('for each in "ab":\n    step()\n    WebPage(each)\n');
    expect(removePage(figure, pagesIn(figure)[0]!)).toBeNull();
  });
});
