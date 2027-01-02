import { describe, expect, it } from "vitest";

import { FigureErrorCode } from "./errors";
import { measure, refusalOf } from "./fixtures";
import answers from "./fixtures/python-answers.json";
import { textFor } from "./language/display";
import { runFigure } from "./run";

const NOWHERE = { from: 0, to: 0 };

type Refusal = [program: string, code: FigureErrorCode, underlined: string];

const REFUSALS: Refusal[] = [
  ["class A:\n    pass", FigureErrorCode.NotSupported, "class A:\n    pass"],
  ["import math", FigureErrorCode.NotSupported, "import math"],
  ["a, *b = [1, 2, 3]", FigureErrorCode.NotSupported, "*"],
  ["r = set([1, 1, 2])", FigureErrorCode.NameUnknown, "set"],
  ["while True:\n    pass", FigureErrorCode.RunsTooLong, "pass"],
  ["xs = [1]\nfor x in xs:\n    xs.append(x)", FigureErrorCode.RunsTooLong, "xs.append"],
  ["xs = [0] * 10 ** 9", FigureErrorCode.RunsTooLong, "[0] * 10 ** 9"],
  ["s = 'a' * 10 ** 5\nwhile True: len(s)", FigureErrorCode.RunsTooLong, "len(s)"],
  ["def f():\n    return f()\nf()", FigureErrorCode.CallsTooDeep, "f()"],
  ["g = (n for n in [1] if list(g))\nr = list(g)", FigureErrorCode.CallsTooDeep, "list(g)"],
  ["while True:\n    Text('a')", FigureErrorCode.TooManyObjects, "Text('a')"],
  ["wait(400)\nwait(400)", FigureErrorCode.StepTooLong, "wait(400)"],
  ["r = 5 +", FigureErrorCode.Unfinished, "+"],
  ["if True: r = 5 +", FigureErrorCode.Unfinished, "+"],
  ["for i in range(3)\n    pass", FigureErrorCode.MissingColon, ")"],
  ["if RED == '#f80'\n    pass", FigureErrorCode.MissingColon, "'"],
  ["for i in range(3):\npass", FigureErrorCode.MissingInside, ":"],
  ["a = Text('a'\nb = 1", FigureErrorCode.MissingBracket, "("],
  ["a = Text('a)\nb = 1", FigureErrorCode.MissingQuote, "'a)"],
  ["a = Text(“a b”)", FigureErrorCode.CurlyQuotes, "“a"],
  ["if True:\n    a = 1\n  b = 2", FigureErrorCode.Indentation, "b = 2"],
  ["if True:\n    a = 1\n      b = 2", FigureErrorCode.Indentation, "b = 2"],
  ["5 = r", FigureErrorCode.NotValidHere, "5"],
  ["r = sum(i for i in [1], 2)", FigureErrorCode.NotValidHere, ","],
  ["def f():\n    n += 1\nn = 0\nf()", FigureErrorCode.NameBeforeValue, "n"],
  ["r = 5\nr()", FigureErrorCode.NotCallable, "r"],
  ["a = Text('a')\na.fade_in", FigureErrorCode.NotCalled, "a.fade_in"],
  ["Text('a').fade()", FigureErrorCode.MemberUnknown, "fade"],
  ["t = Text('a')\nt.text = 'b'", FigureErrorCode.MemberSet, "t.text"],
  ["Text('a', colour=RED)", FigureErrorCode.ArgumentUnknown, "Text('a', colour=RED)"],
  ["Text('a', text='b')", FigureErrorCode.ArgumentTwice, "Text('a', text='b')"],
  ["Text()", FigureErrorCode.ArgumentMissing, "Text()"],
  ["Circle(radius='big')", FigureErrorCode.ArgumentWrong, "Circle(radius='big')"],
  ["step(1)", FigureErrorCode.ArgumentsTooMany, "step(1)"],
  ["Circle().hide(1)", FigureErrorCode.ArgumentsTooMany, "Circle().hide(1)"],
  ["Box().set(20)", FigureErrorCode.ArgumentUnnamed, "Box().set(20)"],
  ["Box().set(width=0)", FigureErrorCode.ArgumentWrong, "Box().set(width=0)"],
  ["Box().set(color=RED)", FigureErrorCode.ArgumentUnknown, "Box().set(color=RED)"],
  ["Image(' ')", FigureErrorCode.ArgumentWrong, "Image(' ')"],
  ["Image('a.png').recolor(RED)", FigureErrorCode.MemberUnknown, "recolor"],
  ["Image('a.png').change_to('b.png')", FigureErrorCode.MemberUnknown, "change_to"],
  ["Text('a').set(width=9)", FigureErrorCode.ArgumentUnknown, "Text('a').set(width=9)"],
  ["Plot([1, 2]).set(width=9)", FigureErrorCode.ArgumentUnknown, "Plot([1, 2]).set(width=9)"],
  [
    "Group(Box(), Star()).set(bold=True)",
    FigureErrorCode.ArgumentUnknown,
    "Group(Box(), Star()).set(bold=True)",
  ],
  ["Bars([1])[0].set(layer=1)", FigureErrorCode.MemberUnknown, "set"],
  ["a = Box()\nstep()\na.set(width=9)", FigureErrorCode.SetLater, "a.set(width=9)"],
  [
    "Pie([1]).glide_to((9, 9), lag=1)",
    FigureErrorCode.ArgumentUnknown,
    "Pie([1]).glide_to((9, 9), lag=1)",
  ],
  ["r = 'Score: ' + 5", FigureErrorCode.CannotCombine, "'Score: ' + 5"],
  ["r = 3 < '4'", FigureErrorCode.CannotCompare, "3 < '4'"],
  ["for i in 5: pass", FigureErrorCode.NotIterable, "5"],
  ["r = 5[0]", FigureErrorCode.NotIndexable, "5[0]"],
  ["r = 'abc'\nr[0] = 'x'", FigureErrorCode.NotChangeable, "r[0]"],
  ["r = [1, 2][1.0]", FigureErrorCode.IndexNotWhole, "[1, 2][1.0]"],
  ["r = [1, 2][2]", FigureErrorCode.IndexOutside, "[1, 2][2]"],
  ["r = {'a': 1}['b']", FigureErrorCode.KeyMissing, "{'a': 1}['b']"],
  ["r = {[1]: 2}", FigureErrorCode.KeyNotAllowed, "[1]"],
  ["[1].remove(2)", FigureErrorCode.ItemMissing, "[1].remove(2)"],
  ["Code('a = 1').highlight(2)", FigureErrorCode.LineOutside, "Code('a = 1').highlight(2)"],
  ["a, b = 1, 2, 3", FigureErrorCode.UnpackMismatch, "a, b"],
  ["r = max([])", FigureErrorCode.NothingToPick, "max([])"],
  ["r = int('four')", FigureErrorCode.NotANumber, "int('four')"],
  ["r = 1e308 * 10", FigureErrorCode.NumberTooLarge, "1e308 * 10"],
  ["r = 5 / 0", FigureErrorCode.DivideByZero, "5 / 0"],
  ["r = range(0, 5, 0)", FigureErrorCode.CountByZero, "range(0, 5, 0)"],
  ["r = str(Circle())", FigureErrorCode.NoTextForm, "str(Circle())"],
  ["d = {1: 1}\nfor k in d: d[2] = 2", FigureErrorCode.ChangedWhileLooping, "d"],
  ["Group([])\nGroup()", FigureErrorCode.ArgumentWrong, "Group()"],
  ["with 5:\n    pass", FigureErrorCode.OnlyTogether, "5"],
  ["with together:\n    step()", FigureErrorCode.NotInsideTogether, "step()"],
  ["bars = Bars([1, 2])\nbars[0] = bars[1]", FigureErrorCode.SwapBars, "bars[0]"],
  [
    "a = Circle()\nArrow(a, (9, 9)).shift(1)",
    FigureErrorCode.MovesWithOthers,
    "Arrow(a, (9, 9)).shift(1)",
  ],
  [
    "Table([[1, 2]])[0].swap(0, 1)",
    FigureErrorCode.MovesWithOthers,
    "Table([[1, 2]])[0].swap(0, 1)",
  ],
];

describe("running a figure's Python", () => {
  it("gives Python's own answer to every program it runs", () => {
    const wrong = Object.entries(answers)
      .map(([program, python]) => ({ program, python, ours: answerTo(program) }))
      .filter(({ python, ours }) => ours !== python);
    expect(wrong).toEqual([]);
  });

  it("refuses the rest, endless loops included, and underlines what to change", () => {
    expect(REFUSALS.map(([program]) => [program, ...refusalOf(program)])).toEqual(REFUSALS);
  });
});

function answerTo(program: string): string {
  const result = runFigure(program, measure);
  if (!result.ok) return result.error.code;
  const answer = result.figure.names.get("r");
  return answer === undefined ? "never set" : textFor(answer, { spend: () => {} }, NOWHERE);
}
