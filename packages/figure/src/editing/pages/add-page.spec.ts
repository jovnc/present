import { describe, expect, it } from "vitest";

import { run, sidesOf } from "../../fixtures";
import { addPage, PageRefusal } from "./add-page";

describe("adding a web page to a step", () => {
  it.each([
    [
      "at the end of the first step",
      0,
      "report.html",
      `
  a = Text("a")
  a.fade_in()
+ report = WebPage("report.html")

  step()
  a.pulse()
`,
    ],
    [
      "at the end of a later step, in place of the page before",
      1,
      "https://www.example.com/report",
      `
  a = WebPage("a.html")
  step()
  b = Text("b")
+ example = WebPage("https://www.example.com/report")
  step()
  b.pulse()
`,
    ],
    [
      "in one round of a loop",
      2,
      "pages/The report.html",
      `
  for i in range(3):
      step()
      Text(i)
+     if i == 1:
+         the_report = WebPage("pages/The report.html")
`,
    ],
    ["in an empty figure", 0, "report.html", '\n+ report = WebPage("report.html")\n'],
    [
      "under another name when its own is taken",
      0,
      "text.html",
      `
  text = Text("a")
+ page = WebPage("text.html")
`,
    ],
    [
      "under another name when its own means something",
      0,
      "range.html",
      `
  a = [Text(i) for i in range(2)]
+ page = WebPage("range.html")
`,
    ],
    [
      "under another name when its own is a word of the language",
      0,
      "class.html",
      '\n+ page = WebPage("class.html")\n',
    ],
  ])("puts it %s", (_, step, address, diff) => {
    const { before, after } = sidesOf(diff);
    const added = addPage(run(before), address, step);
    expect(added && "figure" in added && added.figure.program.source).toBe(after);
  });

  const { StepTaken, CameraHere, CameraLater } = PageRefusal;
  const PAGE = 'a = WebPage("a.html")\n';
  it.each([
    [
      "the step already brings one in",
      PAGE,
      0,
      StepTaken,
      0,
      `${PAGE}\nstep()\nb = WebPage("b.html")\n`,
    ],
    [
      "the step moves the camera",
      `${PAGE}step()\na.zoom_to(TOP)\n`,
      1,
      CameraHere,
      1,
      `${PAGE}step()\na.zoom_to(TOP)\n\nstep()\nb = WebPage("b.html")\n`,
    ],
    [
      "a later step moves the camera",
      `${PAGE}step()\nstep()\na.zoom_to(TOP)\n`,
      1,
      CameraLater,
      2,
      null,
    ],
    [
      "the step brings one in and a later step moves the camera",
      `${PAGE}step()\na.zoom_to(TOP)\n`,
      0,
      CameraLater,
      1,
      null,
    ],
  ])("says no when %s", (_, source, step, refusal, at, inNewStep) => {
    const refused = addPage(run(source), "b.html", step);
    if (!refused || !("refusal" in refused)) throw new Error("It was added");
    expect([refused.refusal, refused.step]).toEqual([refusal, at]);
    expect(refused.inNewStep?.figure.program.source ?? null).toBe(inNewStep);
  });
});
