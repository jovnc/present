import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { removeStep } from "./remove-step";

describe("deleting a step that moves web pages", () => {
  it.each([
    [
      "its camera move",
      1,
      `
  a = WebPage("a.html")
- step()
- a.zoom_to(BOTTOM)
  step()
  a.zoom_to(TOP)
`,
    ],
    [
      "its page, in with the next one when that still shows it",
      1,
      `
  a = WebPage("a.html")
  step()
  b = WebPage("b.html")
  b.push_in(LEFT)
  b.zoom_to(BOTTOM)
- step()
  Text("a")
`,
    ],
    [
      "its page, when the next step brings in another",
      0,
      `
- a = WebPage("a.html")
- a.zoom_to(BOTTOM)
-
- step()
  b = WebPage("b.html")
  b.zoom_to(TOP)
`,
    ],
    [
      "its camera move, when the next step has one",
      0,
      `
  a = WebPage("a.html")
- a.zoom_to(BOTTOM)
- step()
  a.zoom_to(TOP)
`,
    ],
    [
      "no camera move that later steps still show",
      0,
      `
  a = WebPage("a.html")
  a.zoom_to(BOTTOM)
- step()
  Text("a")
`,
    ],
    [
      "the entrance of a page that comes back later",
      0,
      `
  a = WebPage("a.html")
- a.slide_in()
- step()
  b = WebPage("b.html")
  step()
  a.load_in()
`,
    ],
  ])("takes a step out with %s", (_, step, diff) => {
    const { before, after } = sidesOf(diff);
    expect(removeStep(run(before), step)?.program.source).toBe(after);
  });
});
