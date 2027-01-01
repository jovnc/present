import { describe, expect, it } from "vitest";

import { FigureErrorCode } from "../errors";
import { refusalOf, run } from "../fixtures";

const QUEUE = 'report = WebPage("queue.html")\n';
const TWO = `${QUEUE}step()\nother = WebPage("other.html")\n`;

describe("showing a web page", () => {
  it.each([
    ["from the step that makes it", "step()\nWebPage('a.html')", ["", "a.html slide"]],
    ["sliding in", "WebPage('a.html').slide_in()", ["a.html slide"]],
    ["loading in", "WebPage('a.html').load_in()", ["a.html load"]],
    ["pushing in from a side", "WebPage('a.html').push_in(RIGHT)", ["a.html push RIGHT"]],
    [
      "only from its first entrance, when it has one",
      "a = WebPage('a.html')\nstep()\na.load_in()",
      ["", "a.html load"],
    ],
    [
      "again, when a later step brings it back",
      "a = WebPage('a.html')\na.slide_in()\nstep()\nWebPage('b.html')\nstep()\na.push_in(LEFT)",
      ["a.html slide", "b.html slide", "a.html push LEFT"],
    ],
  ])("shows it %s", (_, source, expected) => {
    const shown = run(source).pageMoves.map(({ entering }) => {
      if (!entering) return "";
      const side = "from" in entering ? [entering.from] : [];
      return [entering.page.name, entering.entrance, ...side].join(" ");
    });
    expect(shown).toEqual(expected);
  });

  it.each([
    ["zoom_to((72, 32, 46))", { motion: "zoom", target: { x: 72, y: 32, width: 46 } }],
    ["fade_to((9, 8, 7, 6))", { motion: "fade", target: { x: 9, y: 8, width: 7, height: 6 } }],
    ["jump_to([1.5, 2, 3])", { motion: "jump", target: { x: 1.5, y: 2, width: 3 } }],
    ["zoom_to(TOP)", { motion: "zoom", target: "TOP" }],
    ["zoom_to(BOTTOM)", { motion: "zoom", target: "BOTTOM" }],
    ["zoom_to(WHOLE)", { motion: "zoom", target: "WHOLE" }],
  ])("moves the camera with %s", (call, expected) => {
    const { pageMoves, objects, stepLengths } = run(`${QUEUE}step()\nreport.${call}`);
    expect(pageMoves[1]?.camera).toMatchObject(expected);
    expect({ objects, stepLengths }).toEqual({ objects: [], stepLengths: [0, 0] });
  });

  const { PageNotShowing, PageComesLater, SecondCameraMove, SecondPageChange, ArgumentWrong } =
    FigureErrorCode;
  it.each([
    [`${QUEUE}WebPage("b.html")`, SecondPageChange, 'WebPage("b.html")'],
    [`${TWO}report.slide_in()`, SecondPageChange, "report.slide_in()"],
    [
      `${QUEUE}report.zoom_to(TOP)\nreport.fade_to(BOTTOM)`,
      SecondCameraMove,
      "report.fade_to(BOTTOM)",
    ],
    [`${TWO}report.zoom_to(TOP)`, PageNotShowing, "report.zoom_to(TOP)"],
    [
      `${QUEUE}step()\nreport.zoom_to(TOP)\nWebPage("b.html")`,
      PageNotShowing,
      "report.zoom_to(TOP)",
    ],
    [
      `${QUEUE}step()\nreport.zoom_to(TOP)\nstep()\nWebPage("b.html")\nstep()\nreport.push_in(LEFT)`,
      PageComesLater,
      "report.zoom_to(TOP)",
    ],
    [`${QUEUE}report.zoom_to(TOP)\nreport.slide_in()`, PageNotShowing, "report.zoom_to(TOP)"],
    [
      `${QUEUE}report.slide_in()\nstep()\nWebPage("b.html")\nstep()\nreport.zoom_to(TOP)\nstep()\nreport.load_in()`,
      PageNotShowing,
      "report.zoom_to(TOP)",
    ],
    [`${QUEUE}report.push_in(TOP)`, ArgumentWrong, "report.push_in(TOP)"],
    ['WebPage(" ")', ArgumentWrong, 'WebPage(" ")'],
    ["Text('a', color=WHOLE)", ArgumentWrong, "Text('a', color=WHOLE)"],
  ])("refuses %s", (source, code, underlined) => {
    expect(refusalOf(source)).toEqual([code, underlined]);
  });

  it.each(["LEFT", "RED", "(1, 2)", "(1, 2, 0)", "(1, 2, 3, 0)", "(1, 2, 3, 4, 5)", '"top"'])(
    "refuses to point the camera at %s",
    (target) => {
      const call = `report.zoom_to(${target})`;
      expect(refusalOf(QUEUE + call)).toEqual([ArgumentWrong, call]);
    },
  );
});
