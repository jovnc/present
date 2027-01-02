import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { PageEntrance } from "../../language/pages";
import { Side } from "../../objects/slide";
import { changeAddress, changeArrival } from "./change-page";
import { pagesIn } from "./showing";

describe("changing a web page's address", () => {
  it.each([
    [
      "in its call",
      `
- a = WebPage("a.html")
+ a = WebPage("new.html")
  step()
  a.zoom_to(TOP)
`,
    ],
    [
      "where a name holds it",
      `
- home = "a.html"
+ home = "new.html"
  WebPage(home)
`,
    ],
    [
      "in its call, when other things use the name too",
      `
  home = "a.html"
  Text(home)
- WebPage(home)
+ WebPage("new.html")
`,
    ],
    [
      "in a list that a loop goes through",
      `
- for each in ["a.html", "b.html"]:
+ for each in ["new.html", "b.html"]:
      step()
      WebPage(each)
`,
    ],
  ])("changes it %s", (_, diff) => {
    const { before, after } = sidesOf(diff);
    const figure = run(before);
    expect(changeAddress(figure, pagesIn(figure)[0]!, "new.html")?.program.source).toBe(after);
  });

  it("says no when other pages would change too", () => {
    const figure = run('for i in range(2):\n    step()\n    WebPage(f"{i}.html")\n');
    expect(changeAddress(figure, pagesIn(figure)[0]!, "new.html")).toBeNull();
  });
});

describe("changing how a web page comes in", () => {
  const SLIDE = { entrance: PageEntrance.Slide } as const;
  const LOAD = { entrance: PageEntrance.Load } as const;
  const PUSH = { entrance: PageEntrance.Push, from: Side.Right } as const;
  it.each([
    [
      "writes what it does",
      1,
      PUSH,
      `
  step()
- a = WebPage("a.html")
+ a = WebPage("a.html").push_in(RIGHT)
  a.zoom_to(TOP)
`,
    ],
    [
      "changes what is written",
      1,
      LOAD,
      `
  step()
  a = WebPage("a.html")
- a.push_in(LEFT)
+ a.load_in()
`,
    ],
    [
      "writes nothing to slide in",
      1,
      SLIDE,
      `
  step()
  a = WebPage("a.html")
- a.load_in()
  step()
`,
    ],
    [
      "writes that it slides in when it was made before",
      1,
      SLIDE,
      `
  a = WebPage("a.html")
  step()
- a.load_in()
+ a.slide_in()
`,
    ],
    [
      "changes only the entrance of the step on screen",
      2,
      PUSH,
      `
  a = WebPage("a.html")
  a.slide_in()
  step()
  WebPage("b.html")
  step()
- a.load_in()
+ a.push_in(RIGHT)
`,
    ],
  ])("%s", (_, step, arrival, diff) => {
    const { before, after } = sidesOf(diff);
    expect(changeArrival(run(before), step, arrival)?.program.source).toBe(after);
  });
});
